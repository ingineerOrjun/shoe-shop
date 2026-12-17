# Production-readiness audit: REELO JUTA GHAR

Audited 17 December 2026 against commit `8b340c0`, by reading the source, schema, API, auth, admin and
deployment config, and by trying the attacks below against the local dev server.
Status column: **open** until a fix is written *and* tested; the final status is updated at the end of the work.

## Findings

### Critical

| # | Finding | Evidence | Files |
| --- | --- | --- | --- |
| C1 | **No stock tracking at all.** Only a product-wide "available" switch and a list of sizes. The shop can sell size 41 when there are none, and two customers can buy the last pair. Cancelling an order cannot return anything to stock. | `server/types.ts` Product has no quantities; `buildOrder` checks only `available`, listed colour and listed size. | `supabase/migrations`, `server/store/*`, `server/orders.ts`, `server/types.ts`, `src/admin.jsx`, `src/shop.jsx` |
| C2 | **Stored XSS through the product name.** `src/art.js` builds SVG markup with the name inside `aria-label="..."` without escaping, and React injects it with `dangerouslySetInnerHTML`. | Proven: a product named `Probe"><img src=x onerror="window.__xss=1">` ran script on `/product/xss-probe` (`window.__xss === 1`). Needs an owner session to plant, but then runs for every shopper. A legitimate name with `"` also breaks the drawing. | `src/art.js` |
| C3 | **Production safety depends on `process.env.NETLIFY` at function run time.** Netlify documents that variable for builds; it is not confirmed for functions. If it is absent: a deploy missing Supabase settings silently uses the bundled JSON sample store; sessions are signed with a key derived from the password instead of `ADMIN_SESSION_SECRET`; and CDN purges after admin changes never run. | `server/store/index.ts:14`, `server/auth.ts:10`, `server/api.ts:18` | same |

### High

| # | Finding | Files |
| --- | --- | --- |
| H1 | **Login brute-force protection does not work on serverless.** Attempts are counted in memory, per function instance; Netlify runs many short-lived instances, so the 5-try limit resets constantly. Minimum password length is 8. | `server/auth.ts`, `server/api.ts` |
| H2 | **No rate limit on `POST /api/orders`.** A script can place unlimited fake orders: floods Telegram, fills the orders list, and once stock exists, ties up every pair (stock denial). | `server/api.ts`, `server/orders.ts` |
| H3 | **Duplicate orders.** Nothing stops the same checkout being submitted twice (double tap on a slow connection, retry after a timeout, two tabs). | `src/ui.jsx`, `server/api.ts`, store |
| H4 | **Order status can move anywhere**, including from "cancelled" back to "new", which will double-count stock once C1 is fixed. | `server/api.ts`, store, `src/admin.jsx` |
| H5 | **Sessions cannot be revoked.** Signing out only deletes the cookie in that browser; a copied cookie stays valid for 12 hours, and changing the password does not end it. | `server/auth.ts` |
| H6 | **No security headers.** No `Content-Security-Policy`, `X-Frame-Options`/`frame-ancestors` (the owner area can be framed for clickjacking), `X-Content-Type-Options`, or `Referrer-Policy`. | `netlify/functions/pages.ts`, `server/api.ts`, `netlify.toml` |
| H7 | **Uploaded files are trusted by their declared type.** The server checks the browser-supplied MIME type only, not the file's bytes. | `server/api.ts` |

### Medium

| # | Finding |
| --- | --- |
| M1 | Price changes between adding to bag and checkout are charged silently: the bag shows the old price, the order uses the new one. |
| M2 | After an order, the catalogue CDN cache (60 s + 10 min stale-while-revalidate) can keep showing a size as available after it sold out. The server still refuses it, but the customer finds out only at checkout. |
| M3 | Saved-items count includes products that were deleted. |
| M4 | Owner area order status menu offers every status even where it makes no sense. |
| M5 | JSON endpoints accept any `content-type` (defence in depth against form-based cross-site posts; SameSite=Strict and Origin checks already block them). |
| M6 | `position` (display order) is not range-checked; a huge number causes a database error (500). |
| M7 | Session cookie gets `Secure` only when the request URL is `https:`; should always be set outside local development. |

### Low

| # | Finding |
| --- | --- |
| L1 | Owner password is held in plain text in an environment variable. Acceptable for one owner; a hashed variable (scrypt) would be stronger. |
| L2 | Order confirmation has no "Continue shopping" button. |
| L3 | The bag does not mark lines that went out of stock until checkout. |
| L4 | No privacy note on how customer names, phones and addresses are used and kept. |
| L5 | `/api/admin/session` reveals whether the store is local or Supabase (harmless, but unneeded). |

### Checked and found sound

- Every admin route except session/login/logout is behind `isAdmin()` before any work (`server/api.ts:96`).
- Prices, totals and line prices are computed on the server from the database; browser prices are ignored (tested).
- Password comparison is constant-time (`timingSafeEqual` over hashes); cookie is HttpOnly, SameSite=Strict, Path=/api, HMAC-signed with expiry.
- Cross-site POSTs to orders and admin are rejected by the Origin check (tested).
- Supabase service-role key is read only on the server; the client bundle contains no secrets (checked `dist/assets`).
- All tables have row level security with no public policies; the database functions are revoked from `anon`/`authenticated`.
- Photo slot names are validated against a fixed pattern; local file serving uses `basename` (path traversal tested).
- Error responses are generic; details go only to server logs.

## Inventory migration (explained before implementing)

**Current model:** `products` + `product_colours` + `product_sizes`; no quantities. It cannot support stock.

**New model:** one row per sellable variant, colour × size:

```
product_stock (product_id → products, colour, size, quantity >= 0, primary key (product_id, colour, size))
```

- Colour and size both matter for shoes (a black 41 and a tan 41 are different boxes). Every listed colour × size gets a row; saving a product adds rows (quantity 0) for new colours/sizes and removes rows for ones taken away.
- **Ordering** (`create_order`, one transaction): for each line, in a fixed order to avoid deadlocks,
  `update product_stock set quantity = quantity - n where ... and quantity >= n`. If any line cannot be taken,
  the whole order rolls back with "out of stock". Row locks make this safe when many customers order the same pair at once.
- **Cancelling** (`set_order_status`): locks the order row, refuses moving out of "cancelled", and puts the pairs back
  in the same transaction, so stock can be returned only once.
- **Owner stock edits** (`set_stock`): each change carries the quantity the owner saw; if an order changed it meanwhile,
  the save is refused with "stock changed, reload", so an owner's edit never silently overwrites a sale.
- **Duplicates**: the checkout sends a one-time key; `orders.idempotency_key` is unique, and a repeat returns the first order.
- **Rate limits**: `orders.client_hash` (a keyed hash of the IP, never the raw IP) and the phone number are counted per hour inside `create_order`.
- **Login attempts**: a `login_attempts` table (keyed IP hash + time) so the limit holds across all function instances.
- **Shoppers see** only "sold out" per colour and size, never exact quantities. A product with no stock at all shows as unavailable.
- **Existing data**: the migration gives every existing colour × size a row with quantity 0. Nothing is deployed yet, so no live data is affected; after migrating, the owner enters real counts in `/admin`.

Migration file: `supabase/migrations/0002_inventory_security.sql` (run after `0001_init.sql`).
