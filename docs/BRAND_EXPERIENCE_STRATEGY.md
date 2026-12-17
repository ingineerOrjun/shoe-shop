# REELO JUTA GHAR — Brand Experience Strategy

Status: **proposal, not implemented.** Nothing in this document has been built. It sets the design direction for the work planned in [REDESIGN_ROADMAP.md](REDESIGN_ROADMAP.md). The findings behind it are in [UX_AUDIT.md](UX_AUDIT.md), and page-level detail is in [PAGE_REDESIGN_SPEC.md](PAGE_REDESIGN_SPEC.md).

**Starting point (confirmed in code, `src/style.css`):**
- The current site already uses the brand palette as CSS variables: `--ink`, `--ivory`, `--orange`, `--steel` and `--white`.
- It has two support tones, `--grey #5b6270` for secondary text and `--line #dcd8cf` for rules, plus `--tile #e9e6df` for image backgrounds.
- It uses one corner radius (`--r: 6px`).
- Headings are Space Grotesk in uppercase with tight letter spacing; body text is 15px Inter.

This strategy **keeps that foundation**. It sharpens and systematises it rather than replacing it.

---

## 1. Brand experience principles

1. **Kathmandu confidence, not imitation.** REELO is a local shop with a sporty, confident voice. It should never look like a reskinned global brand. It earns distinction through its own type rhythm, its orange "step" accent, plain-spoken copy, and being visibly rooted in Koteshwor.
2. **Show the real shoe, honestly.** Every product image should be the actual pair on the actual shelf, photographed consistently. If a photo isn't available yet, the drawn illustration stays, clearly as an illustration. Never use stock photos of shoes the shop doesn't sell.
3. **Answer the buying questions before they're asked.** On every product and in the bag, the customer should be able to see:
   - Is my size here?
   - What does it cost, all in?
   - How do I get it?
   - Can I exchange it?
   - Who do I call?

   Wherever the shop has not decided yet, keep the `[To be added]` placeholder until it has.
4. **One clear next step per screen.** Each screen has a single primary orange action, with anything else secondary.
5. **Fast on a phone on mobile data.** Most visitors will be on phones. Weight, tap size and thumb reach matter more than desktop flourish.
6. **Trust through facts, not claims.** No fake reviews, star ratings, "only 2 left" pressure, countdown timers or "authorised dealer" badges. Show the address, the map, the real store photo, the phone number and the policies.
7. **Store and site are one shop.** The site should make walking in feel as natural as ordering: "Try it in Koteshwor" is a real advantage over online-only sellers.

## 2. Visual design language

**"Sport-luxury minimal":** generous space, big confident type, one hot accent, and calm surfaces.

| Element | Direction |
|---|---|
| Surfaces | Ivory as the base and Midnight for statement sections. White is reserved for product image stages and form fields. No gradients except the existing soft hero light beam. No glassmorphism. |
| Accent | Orange is used sparingly, as a signal for: the primary action, active state, sale price, and the brand "step" line (the short orange rule before taglines, already in use). |
| Graphic motif | The **step line**: a short orange bar followed by spaced uppercase text. It's already used on "Step into your style." Extend it as the brand's signature divider, never as decoration everywhere. |
| Ghost word | Large outlined words behind products (MOVE, CITY, ROAM, VOLT) are already a distinctive device. Keep them on the hero and featured product only, at most one per screen. |
| Corners | Keep the single 6px radius. No pill-shaped cards; pills only for filter chips and badges. |
| Lines | 1px `--line` rules separate content. Avoid boxes-within-boxes. |
| Shadows | Only on floating layers: drawers, dialogs and the sticky add-to-bag bar. Cards have no shadow. |

## 3. Colour usage rules

Brand colours only (see `BRAND.md`). Measured contrast ratios against WCAG 2.1:

| Pair | Ratio | Allowed use |
|---|---|---|
| Midnight `#111827` on Ivory `#F5F3EE` | ~16:1 | All text. |
| Ivory on Midnight | 16.0:1 | All text on dark sections. |
| Midnight on Orange | 4.62:1 | **Text on orange buttons.** The site already does this correctly. Keep it. |
| White on Orange | 3.84:1 | Only for large bold text (18.66px bold or 24px+). Not for button labels at the current 12.8px size. |
| Orange on Ivory | 3.46:1 | Large headings and icons only, e.g. the hero's "MOVE." Never body text or prices. |
| Orange on Midnight | 4.62:1 | Text and icons are fine. |
| Steel `#8B929C` on Ivory | 2.83:1 | **Not for text.** Use it for borders, disabled outlines and decorative strokes. |
| Steel on Midnight | 5.65:1 | Secondary text on dark sections. |
| Grey `#5B6270` on Ivory | 5.53:1 | Secondary text on light sections. This is the current `.kind` colour; keep it. |

Rules:
- At most **one orange element competes for attention** in any viewport: the primary button *or* a sale badge cluster, not five orange things at once.
- **Sale price** is Midnight, with the old price struck through in Grey and an orange "% off" badge. The price itself should not be orange, because it would fail contrast on Ivory.
- **Error** text uses the existing `#B3341A` (a darker orange-red, 5.6:1 on Ivory), with an icon and the field outline. Never colour alone.
- **Remove off-palette tints.** The orange button hover `#ff5f3f` (`src/style.css`) is a new colour. Use a Midnight underline/offset or a 6% darkening instead, and document any tint as a token.
- Category tiles currently use six hard-coded backgrounds (`#232b3d`, `#dcd8cf`, orange, steel, Midnight, `#e9e6df`). When real photography arrives, use a neutral `--tile` stage for every tile, so the photos carry the colour.

## 4. Typography hierarchy

Fonts are already self-hosted (`@fontsource`, Latin subsets): Space Grotesk 500–700 and Inter 400–700. Keep them.

| Token | Font | Size (mobile → desktop) | Weight / case | Use |
|---|---|---|---|---|
| Display | Space Grotesk | 3.2rem → 7.6rem (clamp; current hero) | 700, uppercase, -0.035em | Hero only |
| H1 | Space Grotesk | 2.2rem → 3.4rem | 700, uppercase | Page titles: category, product name |
| H2 | Space Grotesk | 1.75rem → 3rem | 700, uppercase | Section heads ("Shop by category") |
| H3 | Space Grotesk | 1.15rem → 1.35rem | 600, sentence case | Card titles, policy titles |
| Eyebrow | Inter | 0.72rem | 700, uppercase, +0.2em, step line | "Step into your style.", "Featured pair" |
| Body | Inter | 15px → 16px | 400, line-height 1.6 | Copy |
| Small | Inter | 0.84rem (13.4px) | 400, Grey | Meta: style, colours, size range |
| Price | Inter, tabular figures | 1rem cards / 1.35rem product page | 700 | All prices |
| Button | Inter | 0.8rem | 700, uppercase, +0.08em | Buttons |

Rules:
- Use `font-variant-numeric: tabular-nums` for prices and order totals, so columns of NPR amounts line up.
- Never use a font size below 12px; today the smallest is 0.68rem (10.9px), in the bag-count badge.
- Use sentence case for anything longer than five words. Uppercase is for headings and buttons only.
- Measure body text at 60–70 characters per line.

## 5. Spacing system

The current CSS uses ad-hoc values (88px section padding, 32px head margin, 28px gaps). Adopt an **8-point scale** as tokens:

`--s1 4px · --s2 8px · --s3 12px · --s4 16px · --s5 24px · --s6 32px · --s7 48px · --s8 64px · --s9 96px`

- Section rhythm: `--s8` (64px) on mobile, `--s9` (96px) on desktop.
- Inside cards: `--s3` (12px) between text lines, `--s4` (16px) around.
- Page gutters: 20px on mobile (current), 32px from tablet up, and a 1360px max width (current).

## 6. Grid and layout rules

| Breakpoint | Columns | Gutter | Product grid |
|---|---|---|---|
| < 700px | 4 | 16px | 2 per row (current) |
| 700–1000px | 8 | 24px | 3 per row |
| 1000–1240px | 12 | 24px | 3 per row with filter rail |
| ≥ 1240px | 12 | 32px | 3 per row with filter rail (current); 4 without a rail |

- Product cards share one image ratio: **4:5 portrait** for real photography. The current illustrations sit in a roughly square stage. Choose one ratio before the photo shoot (see section 7).
- Use full-bleed sections only for the hero, the featured pair, and the store/visit section.
- Horizontal product rails on mobile show 1.6 cards, so the next card peeks to signal scrolling. Every rail also needs a "View all" link.

## 7. Image and photography guidelines

The site has **no real photographs yet**. Every product and category image is a drawn SVG illustration (`src/art.js`), and the owner area can upload photos for each slot (`Media` slots in `src/ui.jsx`). Photography is the single largest quality upgrade available (see audit finding V-01).

**Product shot list.** The site already supports four views per product: side, pair, detail and sole.
1. **Side (hero):** the outer side, toe pointing right, matching the illustrations so the grid stays consistent.
2. **Pair:** both shoes at three-quarter angle.
3. **Detail:** material, stitching or sole texture, close up.
4. **Sole:** straight down onto the outsole.
5. *Recommended addition later:* **on foot**, on a real Kathmandu street, for lifestyle and category pages.

**Studio standard.** These can be met with a phone and a sheet of card.
- Plain ivory or warm off-white sweep (paper roll), as close to `#F5F3EE` as possible, so photos blend into the site.
- Soft daylight from one side, a white card on the other side to fill shadows, and no flash.
- Same camera height and distance for every shoe, with the shoe filling about 80% of the frame width.
- Shoot at least 2000px on the long edge. The upload pipeline makes 600px and 1600px versions automatically.
- Colour-accurate: shoot each colour variant separately. Never recolour a photo in software to fake a colourway.

**Lifestyle and store.**
- A real photo of the storefront and the inside of the shop, for the Visit section, which currently shows "[Store photograph to be added]".
- Optionally, the owner or staff with permission, and real customers only with written consent.
- Avoid: stock photos, AI-generated people or shoes, and competitor imagery.

**Alt text:** "{Product name}, {colour}, {view}", e.g. "Stride Volt, Ember, side view". This is already close to what the code produces.

## 8. Product card design principles

The current card (`Card` in `src/shop.jsx`) shows: image (with the pair view swapping in on hover), badges, a heart, a quick-view button (desktop hover only), the name, "{style}, {n} colours", the price, "EU x to y" and an "Add to bag" button that opens a size picker.

Principles for the refined card:
1. **The image comes first:** a 4:5 stage, consistent background, and the hover swap to a second view kept on desktop.
2. **Information order:** name → price → colour dots (real swatches, tappable) → "EU 38–44". Combine the style and size line to reduce height.
3. **Badges:** maximum two: "New" (Midnight) and "% off" (orange). "Unavailable" becomes a full-width muted label over the image, not a third badge.
4. **Wishlist heart:** keep it, at a 44×44 tap area.
5. **Quick add:** keep the size picker. Show the **colour chosen on the card** rather than always the first colour (current behaviour, audit V-14), and make it obvious which colour you're adding.
6. **No extras** on cards: no review stars (no review system exists), no fake urgency, no "X people viewing".
7. **Sold out:** when every size is sold out in every colour, show "Sold out, ask in store" with the shop's phone (once it is supplied), instead of hiding the product.

## 9. Button and interaction hierarchy

| Level | Style | Example | Rule |
|---|---|---|---|
| Primary | Orange fill, Midnight text | Add to bag, Place order | One per view |
| Secondary | Midnight fill, white text | Start the finder, Copy order | Supporting action |
| Tertiary | 1.5px outline | Continue shopping, Visit our store | Alternatives |
| Text | Underlined Inter 600 | Size guide, Remove, Back to bag | Low-risk actions |
| Icon | 44×44 tap area | Search, Saved, Bag, Close | Needs an accessible name (already present) |

States: rest → hover (desktop: underline offset or 2px lift, as today) → focus (the existing 3px orange outline; keep it) → pressed → disabled (40% opacity plus `cursor:not-allowed`, and the reason given in text, e.g. "Choose a size first") → loading ("Placing order…" text plus a disabled state, already present).

## 10. Animation principles

The site already respects `prefers-reduced-motion` and uses short reveals and a 2px button lift. Keep motion **purposeful and quick**:
- **Durations:** 150ms for hover and press, 250ms for drawers and dialogs, 400ms at most for page reveals.
- **Easing:** `cubic-bezier(.2,.8,.2,1)` (fast out) for entering, linear for fading out.
- **Allowed:** drawer slide, dialog fade and scale, the card image swap, the add-to-bag confirmation (bag count bump, already present), and the hero shoe settling once on load.
- **Not allowed:** autoplaying carousels (the hero currently advances only on tap; keep it that way), parallax tied to scroll, looping animations, confetti, or animated price counters.
- Everything stays off under `prefers-reduced-motion: reduce`.

## 11. Mobile-first design rules

1. Design at 375px first, then scale up.
2. **Thumb zone:** primary actions sit at the bottom: the sticky add-to-bag (already present on the product page), the sticky "Show N pairs" in filters (already present), and checkout's "Place order".
3. **44×44px minimum** for every tap target. Today the bag quantity buttons are 26×26 and Close is 40×40 (audit V-07).
4. **Header:** menu, logo, search, saved and bag. Saved is currently hidden on mobile (audit V-06).
5. **Inputs:** 16px or larger text so iOS doesn't zoom, `type="tel"` with `inputmode="numeric"` for mobile numbers, and `autocomplete` set (already set for name and tel).
6. **No hover-only information.** Quick view is hover-only and correctly hidden on touch; make sure nothing essential depends on hover.
7. **Weight:** with real photos, serve the 600px version in grids (already in the `srcSet`), and lazy-load everything below the first screen (already done).

## 12. Accessibility standards

Target **WCAG 2.2 AA**. Already in place (verified in code): skip link, native `<dialog>` with focus handling, labelled icon buttons, `aria-pressed` on toggles, `aria-live` toasts, sold-out sizes disabled with a spoken reason, reduced motion support, and a visible focus outline.

To add or keep:
- Text contrast follows the table in section 3. Never use Steel for text on light backgrounds.
- Tap targets of at least 24×24 (AA 2.5.8), and 44×44 on mobile as the house rule.
- Form errors linked to their field (`aria-describedby`), shown beside the field and not only in a shared message.
- One `<h1>` per page. The 404 page currently has none (audit V-12).
- Every image gets meaningful alt text; decorative ones get `alt=""`.
- Language: `lang="en"`. If Nepali copy is added later, mark it with `lang="ne"`.
- Test with the keyboard, a screen reader (NVDA on Windows and TalkBack on Android), and at 200% zoom.

## 13. Voice and copy

Short, confident, practical, and in English (Nepali is an open question; see the audit).

| Do | Don't |
|---|---|
| "Pick up in Koteshwor or get it delivered." | "Seamless omnichannel fulfilment." |
| "Not sure of your size? Call the shop." *(once a number exists)* | "Our experts are standing by 24/7!" |
| "EU 42 is sold out in Ember. Try Midnight." | "Hurry! Almost gone!" |

Keep every `[To be added]` placeholder until the owner supplies the real wording.
