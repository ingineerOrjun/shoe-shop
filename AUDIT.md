# Production-readiness audit: REELO JUTA GHAR

Audited 17 December 2026, starting from commit `8b340c0`. I read the source, schema, API, sign-in, owner area and
deployment config, and tried each attack against the running code. **Fixed** means the fix is in the code *and* a test
proves it (test names are given). Nothing was deployed. No Supabase project, real credentials or customer data was used:
tests run on throwaway local databases filled with the sample products.

Checks run after the fixes:

| Check | Result |
| --- | --- |
| `npm run typecheck` | passes |
| `npm run build` | passes |
| Playwright, all tests (`npm test`) | **38 passed**: the 11 earlier tests, plus 16 security, 10 stock and 1 phone-width owner test |
| Both SQL migrations on an in-memory Postgres (PGlite), 20 checks | 20 passed |
| Built site (`npm start`) in a browser with the new content policy | shop, product and owner sign-in pages load; no console errors |

## 1. Critical vulnerabilities

| # | Finding | Status | Proof |
| --- | --- | --- | --- |
| C1 | **No stock at all.** Only an "available" switch per product, so the site could sell sizes that are not there, and two people could buy the last pair. | **Fixed.** Stock is now kept per colour and size; ordering takes it in one database step (see section 6). | `inventory.spec.ts`: all 10 tests. SQL: 20 PGlite checks. |
| C2 | **Stored XSS.** A product name was placed unescaped inside the shoe drawing's markup, which React inserts as HTML. A name such as `Probe"><img src=x onerror=…>` ran script for every shopper (seen in the browser before the fix). | **Fixed** in `src/art.js`, which now escapes the name. A content policy also blocks inline script. | `security.spec.ts` › "product names cannot inject markup into the shop" |
| C3 | **A deployed site could quietly run on sample data and a weak key.** Production was detected through `process.env.NETLIFY` at run time, which is not guaranteed inside functions. If that variable was missing: no database meant the bundled JSON sample store was used; sessions were signed with a key derived from the password; and cache purges never ran. | **Fixed.** The local store and development defaults now need an explicit `REELO_LOCAL_STORE=1`, which only the dev server, tests, `npm start` and `npm run seed` set. Anywhere else, missing settings stop the site with an error. | `security.spec.ts` › "production configuration fails closed" (2 tests) |

## 2. High-priority issues

| # | Finding | Status | Proof |
| --- | --- | --- | --- |
| H1 | Password guessing was limited in memory, per server instance, which does not hold on Netlify. Minimum password length was 8. | **Fixed.** Failed attempts are stored in the database: 5 per connection per 15 minutes, across all instances. Live minimum is 12 characters. | "five wrong passwords lock that connection out…" |
| H2 | No limit on placing orders: a script could flood Telegram and, once stock exists, tie up every pair. | **Fixed.** Limits are 5 orders per connection per hour and 3 per mobile number (cancelled orders not counted). Both can be changed in settings. They are counted inside the order transaction, so parallel requests are counted correctly. | "one connection can place at most 5…", "one phone number…", SQL checks |
| H3 | Duplicate orders from a double tap, a retry after a timeout, or two tabs. | **Fixed.** Each checkout sends a one-time key. Repeats return the first order and do not message the shop again. | "sending the same checkout twice…", "a double-tapped Place order creates one order" |
| H4 | An order's status could go anywhere, including back from "cancelled". | **Fixed.** "Cancelled" is final, and cancelling puts the pairs back exactly once, even when two cancels arrive together. | "cancelling returns the pairs exactly once…" |
| H5 | Sessions could not be revoked. Changing the password did not sign anyone out, and a session's expiry was not bounded. | **Fixed.** Changing `ADMIN_PASSWORD` ends every session. The cookie format is stricter, and expiry is capped at 12 hours. | "changing the password ends existing sessions", "…outlives 12 hours, is refused" |
| H6 | No security headers: the owner area could be framed for clickjacking, and there was no content policy. | **Fixed.** Pages send CSP (`script-src 'self'`, `frame-ancestors 'none'`), X-Frame-Options, nosniff, Referrer-Policy and Permissions-Policy. Static files get the same headers from `netlify.toml`, plus HSTS. | "pages and API answers carry security headers"; checked in the browser |
| H7 | Photo uploads were trusted by the type the browser declared. | **Fixed.** The real type is read from the file's first bytes (JPEG, PNG or WebP only), and files are stored under that type. | "a file is accepted by its real content, not the type it claims" |

Checked and found sound (with tests):
- Every owner action needs a valid signed session: 8 actions × 5 forged or missing cookies.
- Prices, line totals and order totals are computed on the server.
- Cross-site requests are refused with 403.
- The service-role key never reaches the browser (checked `dist/assets`).
- All tables have row-level security with no public policies, and the database functions cannot be called by `anon` or `authenticated`.
- Error replies are generic.

## 3. Medium-priority improvements

| # | Item | Status |
| --- | --- | --- |
| M1 | If a price changed between "add to bag" and checkout, the new price was charged silently. | **Fixed.** The checkout sends the total it showed; if that no longer matches, the customer is told the new total and asked to check. Test: "prices, quantities and totals come from the server". |
| M2 | The CDN can keep a sold-out size showing as available for up to about 60 seconds. | **Mitigated.** The cache is now purged after each order and each cancellation. The server always has the final say, and the customer gets a clear "sold out" message. The purge call itself only runs on Netlify and is **untested** there. |
| M3 | The "Saved" count includes products that have since been deleted. | Open. Small fix in `src/app.jsx`. |
| M4 | The status menu in the owner area offered impossible changes. | **Fixed.** It is locked once an order is cancelled, and cancelling asks for confirmation and explains that the pairs go back into stock. |
| M5 | JSON endpoints accepted any content type. | **Fixed.** `application/json` is now required, so plain HTML forms on other sites cannot post. Test: "cross-site requests and non-JSON bodies…" |
| M6 | A very large display-order number caused a database error. | **Fixed.** It is checked to be between 0 and 1,000,000. |
| M7 | The session cookie was `Secure` only when the request URL said https. | **Fixed.** It is always `Secure` outside local development. |
| M8 | Order quantity sent as text (`"2"`) was accepted. | **Fixed.** Whole numbers only. |
| M9 | On a 375 px phone, the owner's order list ran 5 px off screen when item names were long. Found by the new phone-width test. | **Fixed** in `src/admin.css`. |

## 4. Low-priority improvements

- The owner password is a plain setting. That is acceptable for one owner; a hashed setting (scrypt) would be stronger.
- The login limit is per connection. An attacker with many addresses is slowed, not stopped. A 16+ character password makes this irrelevant in practice.
- The order confirmation has no "Continue shopping" button.
- The session check no longer reveals the store type to visitors. It still tells signed-in owners whether the local test store is in use.
- No customer-facing note on how names, phone numbers and addresses are used and kept.

## 5. Missing business features

These need decisions from you; I invented none of them.
- Delivery charge and delivery areas: the site says "to be confirmed".
- Online payment: eSewa or Khalti (`server/payments.ts` marks where it goes).
- Exchange or return handling, and the exchange policy text, which is still `[To be added]`.
- A message to the customer (SMS) when an order is confirmed.
- Low-stock alerts for the owner, and a stock history showing who changed what.
- Export of orders (CSV) for bookkeeping.
- More than one owner account, with separate passwords.
- Privacy notice.

## 6. Database and inventory architecture

**Before:** `products`, `product_colours` and `product_sizes`, with no quantities. Reliable stock was not possible.

**Now** (`supabase/migrations/0002_inventory_security.sql`, run after `0001`):

- `product_stock(product_id, colour, size, quantity ≥ 0)` holds one row per colour × size. Colour matters because a black 41 and a tan 41 are different boxes.
- `create_order` takes the pairs and saves the order in **one transaction**. Each line runs `update … set quantity = quantity − n where … and quantity >= n`, in a fixed order so parallel orders cannot deadlock. If any line is short, the whole order is rolled back. The same transaction applies the duplicate key and both hourly limits, using advisory locks so that parallel requests count correctly.
- `set_order_status` locks the order. Cancelling returns the pairs once, and "cancelled" is final.
- `set_stock` handles the owner's edits. Each change carries the count the owner saw; if an order changed it meanwhile, the save is refused.
- `save_product` keeps stock rows in line with the listed colours and sizes. Counts are kept, new variants start at 0, and removed ones are dropped.
- `orders.idempotency_key` is unique. `orders.client_hash` is a keyed hash of the IP address; the address itself is never stored. `login_attempts` holds failed sign-ins and is pruned after a day.
- Shoppers receive only "sold out" per variant, never counts.
- The local development store follows the same rules, so the tests exercise the same behaviour.

**What was and was not tested:**
- **Local store:** parallel orders were tested through HTTP. 10 orders competed for 3 pairs and exactly 3 succeeded; multi-line orders were all-or-nothing.
- **SQL:** the functions were tested on PGlite, which has only one connection, so truly parallel Postgres transactions were **not** run. The design relies on standard Postgres row locks (an `UPDATE … WHERE quantity >= n` locks and re-checks the row). This should be confirmed once on a test Supabase project (section 7).

**Existing data:** the migration gives every existing colour × size a row with 0 pairs. Nothing is live yet, so no customer data is affected. After migrating, real counts must be entered, because products with no stock show as unavailable.

## 7. Deployment blockers

1. **Supabase project.** Create it, then run `0001_init.sql` and `0002_inventory_security.sql` in order, **before** deploying this code. The new code calls the new functions.
2. **The Supabase store has never run against a real Supabase project.** Before launch, use a *separate test* Supabase project with a Netlify deploy preview to:
   - place an order;
   - place two orders at once for the last pair;
   - cancel an order;
   - upload a photo;
   - sign in with a wrong password six times.
3. **Netlify settings:**
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD` (12+ characters; 16+ recommended)
   - `ADMIN_SESSION_SECRET` (32+ random characters)
   - `SITE_URL`
   - Never set `REELO_LOCAL_STORE` on Netlify.
4. **Real stock and products.** Delete the samples and enter real products and counts.
5. **Placeholders:** delivery time and charge, materials and care, exchange policy, and the other `[To be added]` items in the README list.
6. **Unverified on Netlify:**
   - the cache purge after changes;
   - `context.ip`, which the per-connection limits depend on;
   - the headers from `netlify.toml` on static files.
   Check all three on the deploy preview.
7. **Custom domain:** update `SITE_URL` and redeploy, then submit the sitemap.

## 8. Files changed

| Area | Files |
| --- | --- |
| Database | `supabase/migrations/0002_inventory_security.sql` (new) |
| Server | `server/api.ts`, `server/auth.ts`, `server/orders.ts`, `server/catalog.ts`, `server/types.ts`, `server/headers.ts` (new), `server/runtime.ts` (new) |
| Stores | `server/store/index.ts`, `server/store/local.ts`, `server/store/supabase.ts` |
| Deployment | `netlify.toml`, `netlify/functions/pages.ts`, `vite.config.ts`, `scripts/serve.ts`, `scripts/seed.ts`, `.env.example`, `.gitignore` |
| Shop | `src/art.js`, `src/data.js`, `src/shop.jsx`, `src/ui.jsx`, `src/style.css` (sold-out size style only) |
| Owner area | `src/admin.jsx`, `src/admin.css` |
| Sample data | `scripts/sample-products.ts` (sample stock, marked as sample) |
| Tests | `tests/security.spec.ts` (new), `tests/inventory.spec.ts` (new), `tests/mobile.spec.ts`, `playwright.config.ts` |
| Docs | `README.md`, `AUDIT.md` |

Still to change for the open items: `src/app.jsx` (M3), and `src/ui.jsx` (a "Continue shopping" button on the confirmation, and a privacy note).
