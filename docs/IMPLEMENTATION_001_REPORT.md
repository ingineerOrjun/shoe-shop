# Implementation 001: Design System V1 + Homepage V2

Date: 18 December 2026. Status: **ready for review. Not merged, not pushed, not deployed.**

## Git

| | |
|---|---|
| Starting point | `main` at `4486c6f` (1 commit ahead of `origin/main`: the audit docs). Working tree clean, no stashes, no uncommitted work. |
| Branch | `feature/reeelo-design-system-home-v2`, spelled exactly as in the directive ("reeelo"). |
| Pushed | No. Pushing to `main` triggers a Netlify deploy, so nothing was pushed. |

## Decisions taken before coding

1. **Photography.** The site has no real photographs. The owner chose **photo-ready slots**:
   - Every homepage image is a real upload slot that already exists in the owner area.
   - Until a photo is uploaded, the slot shows a new studio-style stage built from the existing shoe artwork, labelled **"Sample visual · photography to be added"**.
   - The label disappears automatically when a real photo is uploaded.
   - Nothing was downloaded or generated.
2. **Photo slots come from the server and weren't changed.** The server only accepts a fixed list (`server/catalog.ts`), and server code was out of scope. Homepage V2 reuses `hero`, `cat-men/-women/-sports/-casual/-kids`, `campaign` (editorial) and `store`.
3. **No "Most Wanted" collection.** It would imply sales data that doesn't exist. The collections are New arrivals, Everyday essentials, and Sport & performance, and they're labelled as presentation groupings.
4. **The hero's secondary button.** The directive's "Find your style" replaces the old "Visit our store". The store is still one tap away: "Visit us" in the announcement bar, the menu and the footer.
5. **Mobile header.** Following the directive (logo, search, bag, menu), Saved stays in the menu on phones rather than in the header. This differs from audit finding V-06. It's documented here and easy to revisit.
6. **Conflicts with the audit documents:**
   - The audit roadmap proposed `/about` and `/visit` routes. This milestone forbids new scope beyond the homepage, so Our Story and Visit remain home-page sections (`/#story`, `/#visit`). The anchors work from the nav, menu and footer.

## Design System V1

**Tokens (`src/tokens.css`, new):**
- **Colour:**
  - the brand palette;
  - six derived support tones, documented with their contrast;
  - semantic roles: page, surface, stage, inverse, text primary/secondary/inverse, border, primary and secondary action, hover, focus, disabled, success, warning, error.
- **Type:** display, H1–H3, body, small, label, price and button sizes; line heights and letter spacing.
- **Spacing and layout:** an 8-point spacing scale (`--s1`–`--s10`), gutters with safe areas, content width, section spacing and grid gaps.
- **Other:** radii, two shadows, z-index layers, easing and three durations, header height, tap size (44px).
- **Legacy names** (`--ink`, `--grey`, `--line`, `--tile`, `--r`, `--head`, `--body`) are kept as aliases, so every existing page keeps its styles.

**Components:**
- New in `src/ds.jsx`:
  - `Button` in four levels: primary orange, secondary midnight, outline, and light for dark sections;
  - `Eyebrow` (the orange "step" line);
  - `SectionHead`, `Badge` (new, sale, muted), `SampleNote`, `EmptyState`, `Skeleton`, and `Studio` (the photo-slot fallback).
- Refined:
  - the product `Card` (`src/shop.jsx`): category label, colour dots with one accessible label, compact size range, design-system badges, an underline hover on the name, and 44px add button and heart;
  - Header and desktop nav, the mobile menu (now grouped: Shop / Explore), the announcement bar and the footer (`src/app.jsx`).
- Styles are in `src/ds.css` (new). `src/style.css` lost only rules that belonged to the old homepage. Its hard-coded hover colour `#ff5f3f`, footer colours and header heights now use tokens.

## Homepage V2 (`src/home.jsx` new, `src/brand.jsx` rewritten, `src/home.css` new)

| # | Section | What was built |
|---|---|---|
| 1 | Announcement | One compact line: "Footwear store in Koteshwor, Kathmandu · Order online, pick up in store · Visit us" (a shorter version on phones). Pickup is a real, implemented option; no shipping, discount or timing claims. |
| 2 | Navigation | Desktop: logo · Men, Women, Kids, Sports, Casual, New Arrivals, Sale · search, saved, bag. An animated orange underline marks hover and the current page. The full nav now shows down to 1001px (was 1241px). Phones: menu, logo, search, bag. |
| 3 | Campaign hero | The two-line display headline is staggered ("FIND YOUR" left, "NEXT **MOVE.**" right) and overlaps a wide cinematic photo frame, with a scrim so the text stays readable over any future photo. Supporting line, "Explore collection" (primary) and "Find your style" (outline), plus an "In the spotlight" product link. On phones it has its own composition: the headline, a 250px frame and both buttons all fit on the first screen at 375 and 390. |
| 4 | Shop by category | Five editorial tiles (Men tall, then Women, Sports, Casual, Kids) in a deliberate tone sequence (midnight, stone, orange, steel, white). Each has a number, a large uppercase name and an arrow button, plus hover motion. Over uploaded photos the text switches to ivory with a scrim. |
| 5 | Featured collections | Tabs for New arrivals, Everyday essentials, and Sport & performance; 4 cards; a "View all …" link to the matching real route; and a visible sample note. A swipe rail on phones; an empty state if the catalogue is empty. |
| 6 | Editorial | "MADE FOR THE WAY YOU MOVE." on midnight, with the existing approved story copy and four points. No new claims. Keeps the `#story` anchor. |
| 7 | Store experience | A frame for the storefront photograph (placeholder kept), the verified address and plus code, phone, hours and email kept as `[To be added]`, "Get directions" (the real Google Maps link), and the pickup, delivery and exchange placeholders. Keeps the `#visit` anchor. |
| 8 | Footer | Brand, address and directions · Shop · Explore (Find your pair, Our story, Visit us, Saved) · Help (Contact, Delivery, Exchange: `[To be added]`) · Follow (Instagram, Facebook: `[link to be added]`) · the legal line with its automatic sample notice. |

**Removed from the homepage:** the auto-switching hero shoe buttons, the featured pair block, the two colour bands and their duplicate product rails, the finder teaser (the finder is now the hero's second button), the separate trust and social sections (folded into the editorial and the footer), and the illustrative map. Page height went from **8,048px to about 4,800px** on desktop and from **10,127px to about 5,750px** on a 390px phone.

**Also changed:** `src/admin.jsx` **label text only** for the photo slots, so the owner sees where each upload appears ("Home page, campaign hero (wide)" and so on). The slots that are no longer shown are marked "Not shown now". There are no logic, security or authentication changes.

## Sample data

- Uses the existing central sample catalogue (`scripts/sample-products.ts`, seeded only into the local store). No second product system was created.
- Samples are labelled in three places: the collections note, the "Sample visual" labels, and the footer's "Concept website with sample products". All three disappear on their own when real products and photos exist.
- Unchanged and still verified by the tests: sample products get `noindex` and no product structured data. The live Supabase catalogue has none of them.

## Motion

- Section headings rise 20px as they scroll into view (CSS scroll-driven, no JavaScript); collection grids rise 8px on tab change.
- Hover motion: card name underline, image or shoe scale on tiles, and arrows nudging on buttons and links.
- Transform-only, with no opacity fades, so nothing is ever hidden while it loads.
- Everything is disabled under `prefers-reduced-motion` (the existing global rule).
- No parallax and no autoplay.

## Tests

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm run build` | Pass |
| `npx playwright test` | **43 / 43 pass**: 39 existing and 4 new |
| New: homepage links and labels | Hero heading and both buttons' routes; the sample label; 5 category routes; tab switching and the "view all" route; product navigation from a card; store placeholders; the directions link |
| New: homepage wishlist and bag | Save from a homepage card updates the Saved count; quick add opens the bag with 1 item |
| New: keyboard | Skip link → Visit us → logo → "Men", with a visible focus outline |
| New: phone hero and menu | At 375×812 and 390×844 the hero buttons fit on the first screen and are at least 44px tall; the grouped menu's "Visit the store" scrolls to the store section |
| Existing overflow test | No horizontal scroll on `/`, `/shop`, `/shop/men`, `/product/volt`, `/finder` or `/admin` at 375, 390, 430, 768 and 1440 |
| Screenshot run | 31 captures, **0 console errors**, **0px overflow** at every size |

No real orders were placed. All test orders went to throwaway local stores (`.data-test` and a scratch folder outside the repository).

## Performance

- Main JavaScript: **214.0 kB** (70.5 kB gzip), down from 215.5 kB. CSS is 44.2 kB (about 10 kB gzip). No new dependencies.
- The owner area is still a separate, lazily loaded file (18.6 kB).
- Photo slots already serve responsive sizes (`srcset` with 600px and 1600px versions). Each slot now has a `sizes` value matching its layout; the hero image loads eagerly with high priority, and everything else loads lazily.
- Fixed aspect ratios and heights on every image frame, so there's no layout shift when photos arrive.
- Not measured here: Lighthouse and real-device performance with real photos.

## Screenshots

In `docs/screenshots/v2/`, named `{view}-{size}.jpg`. Sizes: `desktop` 1440×900, `laptop` 1280×800, `tablet` 1024×768, `mobile` 390×844, `small` 375×812. `-full` means full page.

- Homepage: `home-*.jpg` and `home-*-full.jpg` at all five sizes.
- Sections: `home-categories-*`, `home-collections-*`, `home-story-*`, `home-visit-*`, `home-footer-*`, `menu-mobile.jpg`.
- Regression checks of other pages: `shop-*`, `product-*`, `finder-result-mobile`, `search-mobile`, `bag-mobile`.

The audit's "before" screenshots remain in `docs/screenshots/`.

## Known limitations

1. **No real photography.** The studio stages are illustrations. The biggest visual step up comes when the owner uploads real photos to the slots listed above.
2. **The contrast checker can't read `color-mix()`** (the header background) or backgrounds drawn by sibling layers (the category tiles), so it reported false failures there. These were checked visually and by computed token values instead: midnight on ivory is 16:1, ivory on midnight 16:1, midnight on orange 4.62:1, midnight on steel 5.65:1.
3. **Category tile text over uploaded photos** relies on a scrim. It needs checking with the real photos (audit item P-08).
4. **The mobile header shows no Saved icon** (directive layout). Saved is in the menu.
5. **Bag quantity buttons** are still 26px (audit V-07). The bag and checkout are out of scope for this milestone.
6. **Card product-name links** are 22px tall. They meet WCAG 2.2's 24px rule through spacing; the whole image above is also a link.
7. **The admin slot labels changed**; nothing else in the admin did.

## Not verified

- Real iOS Safari and Android devices, NVDA/TalkBack, and Lighthouse scores.
- The homepage with real uploaded photographs. Uploads work as before, but the new layouts weren't tested with real images.
- The live Netlify or Supabase site, which this branch was not deployed to, by design.
