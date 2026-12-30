# Premium experience: implementation report

Branch `feature/reeelo-premium-experience`, from `main` at `d5f2657`. **Not merged, pushed or deployed.**

## The ten interactions

| # | Interaction | Where | Notes |
|---|---|---|---|
| 01 | Search expand | Header, all sizes | Same matching rules as before. Enter opens the **first result**, because the site has no search results page. Shows up to 8 results |
| 02 | Skeleton handoff | Uploaded photos, owner order and product lists, first catalogue fetch | See "Not applied" |
| 03 | Tab pill glide | Homepage collections | Real tabs: arrow keys, Home, End |
| 04 | Toggle squash | "Available only" and "On sale" filters; owner "Available" and "Show as new" | |
| 05 | Origin-aware menu | Sort | Bottom sheet on phones |
| 06 | Magnetic button | Hero and editorial main buttons | At most 8px |
| 07 | Button to progress | Place order, Save product, Save stock; Add to bag (confirmation only) | Success only after the server answers |
| 08 | Velocity tilt | Product card images | At most 3° |
| 09 | Hold to confirm | Delete product, delete all samples, remove photo | 1.4s hold; Enter or Space opens a confirm dialog |
| 10 | Liquid heart | Cards, quick view, product page | Saving works as before |

### Not applied, and why

- **Skeletons on product lists, product pages and search.** These appear instantly from data already in the page. A skeleton would have needed an artificial delay, which the brief rules out.
- **Loading state on Add to bag and wishlist.** Both save instantly in the browser.
- **Account menu and navigation dropdown.** The site has neither, so the requested "navigation dropdown" screenshot shows the Sort menu.
- **Cancelling an order** keeps its existing confirm dialog, because it is chosen from a status list, not a button.

## Files

- **New:** `src/interact.jsx`, `src/interact.css`, `src/premium.css`, `tests/premium.spec.ts`
- **Changed:** `src/` admin, app, brand, ds, home, shop, ui (`.jsx`), `main.tsx`, `tokens.css`, `home.css`; `tests/shop.spec.ts`, `tests/mobile.spec.ts`; `playwright.config.ts`, `.gitignore`
- **Unchanged:** `server/`, `supabase/`, `netlify/`, `netlify.toml`, `package.json`, environment settings
- **Dependencies added:** none

## Tests

Type checking and the production build pass. **All 61 Playwright tests have passed, but not in one uninterrupted run.**

- The suite was run in parts. In the last full pass, 59 of 61 passed; the two failures were rerun with their whole files (26 tests) and passed.
- Those failures, and four in an earlier run, came with a Windows file-lock error (`EPERM`) in the local test database. It hit different tests each time. That database is used only for local work, never by the live site. It was not fixed, because server code was off limits.
- After that pass, only form field border colours changed. The security and inventory files, the build and the screenshots were run again after it.

Test changes:
- Search, sort and tab tests now use the new controls.
- The overflow test is split into one test per width; it still makes the same 30 checks.
- `TEST_PORT` lets parts of the suite run side by side, each with its own data.

Order tests used the local test database only.

## Accessibility

- Keyboard tested: search, tabs, switches, sort menu, heart, hold to confirm.
- Measured contrast: tab text 5.6, error message 4.9, delete label while held 4.8, switch outline 6.3.
- Fixed: form field borders were 1.4:1; now at least 3.5:1.
- No automated checker (such as axe) is installed, so none was run.

## Performance

| | Before | After |
|---|---|---|
| Shop JavaScript (gzip) | 70.5 kB | 74.0 kB |
| Shop CSS (gzip) | about 10 kB | 13.5 kB |

No sideways scrolling and no console errors at 1440, 1280, 1024, 390 and 375 wide. The photo test confirms the page does not shift when a photo arrives. Lighthouse was not run.

## Known limitations

- Real iPhone and Android devices and screen readers were not tested.
- All shoes are still drawings. The photo handoff was tested with a tiny test image, not real photography.
- The loading screen for the first catalogue fetch has no automated test.
- Checkout remains cash only; bank transfer is still to be built.

## Screenshots

In `docs/screenshots/premium-experience/`: homepage at five sizes, search at five sizes, sort menu, collection tabs, card hover, saved heart, product page, add to bag, checkout, switches, phone menu.

---

# Update: premium inner pages

Branch `feature/reelo-premium-pages`, from `main` at `e070922`. **Not merged, pushed or deployed.** The first upgrade gave the inner pages new controls but left their old layouts. This one redesigns the layouts.

| Page | Change |
|---|---|
| Shop and collections | Midnight title stage, collection strip, a removable chip for each active filter, finder band |
| Product | Larger stage, bigger title and size buttons, pickup, delivery and exchange under the button, dark "The details" section |
| Finder | Full midnight stage; results on ivory |
| Saved | Four across, no filters; an empty list suggests pairs |
| Bag and checkout | Midnight header with three steps; checkout lists what is being ordered |
| Not found, owner sign-in | Same stage |
| Shop and finder with no products | "New stock is on its way" and store details, instead of blaming filters |

- **Files:** new `src/pages.jsx`, `src/pages.css`, `tests/pages.spec.ts`; changed `src/shop.jsx`, `ui.jsx`, `app.jsx`, `admin.jsx`, `admin.css`, `main.tsx`.
- **Unchanged:** checkout fields, order requests, server, database, Netlify settings, dependencies.
- **Photos:** Men, Women, Sports, Casual and Kids stages use the owner's uploaded category photo when there is one. This has not been checked with a real photo.
- **Tests:** all 67 passed, across several runs. In the full pass 64 passed and 3 failed: one Windows file lock in the local test database, and two tests that measured during an animation. Those two now wait for it to finish. All three affected files were rerun and passed.
- **Layout:** no sideways scrolling, console errors or undersized controls (under 24px) at 1440, 1280, 1024, 390 and 375 wide. Bag, checkout, quick view and saved pages were checked at 1440, 1024 and 390.
- **Size (gzip):** JavaScript 75.8 kB (was 74.0), CSS 16.2 kB (was 13.5).

Screenshots: `docs/screenshots/premium-pages/`.
