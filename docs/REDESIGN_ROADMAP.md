# REELO JUTA GHAR — Redesign Roadmap

Status: **plan only. Nothing here is approved or started.** Implementation waits for the owner's explicit approval, one phase at a time.

Finding IDs refer to [UX_AUDIT.md](UX_AUDIT.md), and page sections to [PAGE_REDESIGN_SPEC.md](PAGE_REDESIGN_SPEC.md).

## Ground rules for every phase

- **Keep working software working.** Existing behaviour stays:
  - routes;
  - bag and wishlist storage keys;
  - order, stock, authentication and payment logic;
  - tests.

  Any change to the order, stock or payment logic is listed separately under "Functional / backend" and gets its own tests.
- **No new runtime dependencies** without a stated reason.
- **No invented content.** `[To be added]` placeholders stay until the owner supplies the real text.
- **Every phase:**
  - `npm run typecheck`, `npm run build` and `npx playwright test` (39 tests today) all pass;
  - re-capture the screenshots at 1440 / 1280 / 390 / 375;
  - no horizontal overflow;
  - no console errors.
- **Commit locally after each phase.** Pushing to `main` deploys to Netlify, so push only with approval.

## Owner inputs: the critical path

Several high-impact items can't be built honestly without these. Ask for them now, in parallel with Phase 1.

| # | Input | Unblocks |
|---|---|---|
| O-1 | Phone / WhatsApp number, opening hours, email | V-02, the Visit page, confirmation, contact buttons |
| O-2 | Delivery area, charge and timing (inside/outside the Valley) | V-15, bag, checkout, product facts |
| O-3 | Exchange conditions within 7 days | Product facts, Visit, footer |
| O-4 | Bank transfer: account details and the confirmation process | V-03 |
| O-5 | Product photos (4 views × colours), storefront and interior photos | V-01; the biggest single visual upgrade |
| O-6 | Real products: names, prices, sizes, stock, materials, care, fit notes | Removing the sample catalogue; product page facts |
| O-7 | Spelling "Juta" / "Jutta"; EU or UK sizes; Nepali language yes/no | Brand consistency, size guide |
| O-8 | Analytics tool choice (free and cookie-less recommended; anything paid needs approval) | V-18 |

---

## Phase 1: Brand and design foundation

- **Scope (visual):**
  - Turn the strategy into CSS tokens: spacing scale, type scale, colour tokens.
  - Remove the off-palette colours (V-16).
  - Add 44×44 tap areas everywhere (V-07).
  - Error and field styles, and tabular-figure prices.
  - Give the 404 page an H1 (V-12).
  - No layout changes.
- **Dependencies:** none.
- **Files:** `src/style.css`, `src/admin.css` (tokens only), plus `src/app.jsx` for the 404 heading.
- **Risk:** Low. It's CSS only, but small regressions can appear everywhere.
- **Acceptance:**
  - Screens are visually unchanged apart from the intended tap targets.
  - The measurement script reports no mobile tap target under 44px in the bag, header or dialogs.
  - No text below 4.5:1 contrast.
- **Tests:** the full Playwright suite, a screenshot comparison at 4 sizes, and keyboard-only navigation.

## Phase 2: Homepage

- **Scope (visual):**
  - Cut to about 7 sections (spec 1): an occasion strip in place of the two bands and duplicate rails, and a merged store and trust block.
  - A shorter mobile hero stage.
  - An empty-catalogue state.
- **Scope (functional, small):** new routes `/about` and `/visit` (V-08), with `seo.js` metadata, sitemap entries and the nav and menu links. The old `/#story` and `/#visit` anchors keep working, either by redirect or by keeping short home sections.
- **Dependencies:** Phase 1. Photos (O-5) and contact details (O-1) improve it but aren't required, because the placeholders stay.
- **Files:** `src/app.jsx` (Home, NAV, routes), `src/brand.jsx`, `src/nav.js`, `src/seo.js`, `server/seo.ts` (sitemap), `server/pages.ts` (if the server pre-renders meta for the new paths), `src/style.css`, `tests/shop.spec.ts`.
- **Risk:** Medium. The routing change touches SEO and server rendering.
- **Acceptance:**
  - The home page is at most 5,000px tall at 1440 and at most 6,500px at 390.
  - `/about` and `/visit` return 200 with their own titles.
  - The old anchors still reach the content.
  - Every existing test passes.
- **Tests:** a new test that `/visit` shows the address and Directions link and `/about` has an H1; update tests that click "About" or "Visit our store".

## Phase 3: Product discovery and listing

- **Scope (visual):**
  - Active filter chips, and the size filter first.
  - A "Best for" (occasion) filter, using existing data.
  - Colour dots on cards, with quick add using the chosen colour (V-13).
  - Tappable filter section rows of at least 44px.
  - Search synonyms and description search (V-14).
  - The finder asks "who for" first and explains its matches.
- **Scope (functional, client-only):** a `?q=` search results route on `/shop`; remember the last size for the session.
- **Dependencies:** Phase 1. Synonym vocabulary from the owner is optional.
- **Files:** `src/shop.jsx` (Card, Filters, Shop, Finder), `src/data.js` (filter helpers, synonyms), `src/app.jsx` (Search), `src/style.css`, `tests/shop.spec.ts`.
- **Risk:** Medium. Filters and cards are heavily used.
- **Acceptance:**
  - Choosing a colour dot and quick-adding puts that colour in the bag.
  - "trainer" returns running shoes.
  - Filters show removable chips.
  - The finder results show their matching criteria.
- **Tests:** extend the filter, sort, finder and quick-add tests; add a colour-dot quick-add test.

## Phase 4: Product detail

- **Scope (visual):**
  - Breadcrumb by category.
  - "Best for" chips and a fit note line (rendered only when present).
  - A stock line for the selected size (V-10).
  - Fulfilment facts under the button (placeholders until O-2 and O-3).
  - Call and WhatsApp buttons (hidden until O-1).
  - Mobile swipe gallery and tap-to-zoom.
  - Size guide with an EU/UK/cm table, once O-7 is decided.
- **Scope (functional / backend):**
  - An optional `fitNote` field per product, and optionally `materials` and `care`. This needs a **new migration** (`0003_…`) and owner-area form fields.
  - These are **schema changes: separate approval required.**
- **Dependencies:** Phase 1; O-6 and O-7 for content.
- **Files:** `src/shop.jsx` (Buy, Product), `src/style.css`; for the backend, `supabase/migrations/0003_*.sql`, `server/catalog.ts`, `server/types.ts`, `server/store/*.ts`, `src/admin.jsx`, and the tests.
- **Risk:**
  - Visual part: Low–Medium.
  - Backend part: Medium. It's a schema change, so it must run on staging first and pass `verify_schema.sql` plus new checks.
- **Acceptance:**
  - The sticky bar still works.
  - Sold-out handling is unchanged.
  - Fields with no content render nothing (no empty headings).
  - No invented text appears.
- **Tests:** the existing inventory tests; new tests for the stock line and for the fit note being hidden when empty; schema check updates.

## Phase 5: Bag and checkout

- **Scope (visual):**
  - Order summary in checkout.
  - Pickup/delivery as radio cards, with the address shown only for delivery.
  - Inline field errors (V-05).
  - A full confirmation view with next steps, contact buttons and the items list, plus "last order" recall from local storage (V-04).
- **Scope (functional / backend):** separate approval required.
  - **Bank transfer (V-03):**
    - add `"bank_transfer"` to the allowed payment methods;
    - store it on the order;
    - show the owner-supplied account details on the confirmation only;
    - show the payment method in the owner area and the Telegram message.
  - **Delivery charge (V-15):** if the owner sets fixed charges, compute them **server-side** (never trust the browser) and include them in `expectedTotal`.
  - Neither change touches stock logic. Both need tests, a staging run and the owner's details.
- **Dependencies:** Phase 1; O-1, O-2 and O-4 for the functional parts. The visual part can ship first with placeholders.
- **Files:**
  - Visual: `src/ui.jsx` (Bag), `src/style.css`.
  - Backend: `server/orders.ts`, `server/types.ts`, `server/notify.ts`, `server/store/*.ts`, possibly a migration for the payment method and delivery fee columns, `src/admin.jsx`, `tests/security.spec.ts`, `tests/inventory.spec.ts`, `tests/shop.spec.ts`.
- **Risk:**
  - Visual: Medium (the conversion-critical step).
  - Backend: High (money and order totals).
- **Acceptance:**
  - Existing order, duplicate-submit and price-change tests pass.
  - A pickup order never asks for an address.
  - Errors sit next to their fields.
  - Bank details never appear before an order exists.
  - The server rejects unknown payment methods.
- **Tests:** new end-to-end checkout tests for pickup, delivery and bank transfer; server unit tests for payment validation and the delivery fee; the staging check script extended for the new fields.

## Phase 6: Supporting pages and mobile polish

- **Scope (visual):**
  - The `/about` and `/visit` content once owner material arrives.
  - The Saved icon in the mobile header (V-06), plus "Saved on this phone".
  - An announcement bar with real facts (V-17).
  - Footer contact links.
  - Wishlist states for removed products.
- **Scope (content):**
  - Upload the real photos through the owner area.
  - Run `npm run seed:remove` to delete the sample products (on staging first, with approval).
- **Dependencies:** O-1, O-3, O-5 and O-6.
- **Files:** `src/app.jsx`, `src/brand.jsx`, `src/style.css`, `src/seo.js` (JSON-LD `telephone` and `openingHours` when real).
- **Risk:** Low.
- **Acceptance:**
  - No `[To be added]` remains *only* where the owner has supplied the value; every other placeholder stays.
  - The heart is visible at 375px with no header overflow.
- **Tests:** the mobile spec at 375 and 390; a structured-data check that no empty fields are emitted.

## Phase 7: QA and performance

- **Scope:**
  - Lighthouse mobile at 90 or above for performance and accessibility, with real photos (P-01).
  - Real-device tests on iOS Safari and Android Chrome (P-02).
  - NVDA and TalkBack walk-throughs (P-03).
  - 200% zoom.
  - Contrast over photos (P-08).
  - The owner tests the admin on a phone (P-07).
  - Analytics with funnel events (V-18, after O-8 approval):
    - view product;
    - add to bag;
    - start checkout;
    - order placed;
    - Directions, Call and WhatsApp taps.

    Use no cookies, collect no personal data, and add the tool's origin to the CSP `connect-src` only.
- **Dependencies:** all earlier phases; staging Supabase and Netlify (already set up).
- **Files:** `server/headers.ts` (CSP for analytics only), `index.html`, small event hooks in `src/`.
- **Risk:** Low–Medium (the CSP change).
- **Acceptance:**
  - The thresholds above are met.
  - `npm run staging:check` passes on staging.
  - No console errors.
  - The production go-live checklist (`STAGING.md`) is complete.
  - **Owner approval before production.**
- **Tests:** the full suite, the staging check, a manual device matrix and a Lighthouse report kept in `docs/`.

---

## Summary: visual vs functional work

| Phase | Visual / front-end only | Functional / backend (needs separate approval) |
|---|---|---|
| 1 | Tokens, tap targets, errors, 404 H1 | — |
| 2 | Shorter homepage, store block | `/about` and `/visit` routes, sitemap |
| 3 | Chips, colour dots, finder copy, search synonyms | `?q=` route (client) |
| 4 | Product facts, stock line, gallery | `fitNote` / `materials` / `care` fields (migration 0003) |
| 5 | Checkout layout, confirmation | Bank transfer payment method, server-side delivery fee |
| 6 | Supporting pages, header, footer | Sample removal (data, with approval) |
| 7 | — | Analytics (CSP), performance |

**Recommended first phase:** Phase 1, together with requesting the owner inputs O-1 to O-7. It's low risk, unblocks everything else, and fixes verified accessibility issues. The single biggest visible upgrade, real photography (O-5), depends on the owner rather than on code.
