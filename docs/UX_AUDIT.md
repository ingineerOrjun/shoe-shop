# REELO JUTA GHAR — UX Audit

Date: 18 December 2026. Repository `main` at `d46276d`. **No application code was changed for this audit.**

Companion documents: [BRAND_EXPERIENCE_STRATEGY.md](BRAND_EXPERIENCE_STRATEGY.md) · [PAGE_REDESIGN_SPEC.md](PAGE_REDESIGN_SPEC.md) · [REDESIGN_ROADMAP.md](REDESIGN_ROADMAP.md)

## How this audit was done

- **Source read in full:** `src/app.jsx`, `shop.jsx`, `ui.jsx`, `brand.jsx`, `admin.jsx`, `data.js`, `seo.js`, `nav.js`, `api.js`, `main.tsx`, `art.js` (in part), `style.css` (tokens, breakpoints, type sizes and colours extracted), `server/orders.ts` (payment and fulfilment rules), `server/notify.ts`, the test suite, `README.md`, `BRAND.md`, `AUDIT.md` and `PROMPT.md`.
- **Run locally:**
  - Production build (`npm run build`) served by `scripts/serve.ts` on port 4190.
  - Local JSON store in a throwaway folder outside the repository, holding only the 12 **sample** products.
  - No Supabase, no Telegram, no real customer data.
  - Two test orders were placed in that throwaway store, both named "UX Audit Test (not a real customer)".
- **Browser automation:**
  - Tool: Playwright (Chromium) from the project's own dev dependencies.
  - Captures: 30 page states: 61 viewport screenshots plus 6 full-page ones at 1440×900, 1280×800, 390×844 and 375×812. Quick view was not captured on mobile because it is hidden on touch screens by design.
  - Measured on every capture: horizontal overflow, tap-target sizes, text contrast, H1s and console errors.
  - Reduced motion was on, so screenshots show final states.
- **Benchmark:** the live sites of Nike, Adidas, New Balance, Goldstar, Allbirds and Campus were visited read-only (no sign-in, no forms, no checkout). Bata India returned "Access Denied" and On did not load.
- **Not done:**
  - Real devices, a real screen reader, slow-network throttling and Lighthouse runs.
  - Testing with real photographs, because none exist yet.
  - These are listed under *Potential problems* below.

**Screenshots** are in [`docs/screenshots/`](screenshots/), named `{page}-{size}.jpg`, where size is `desktop`, `laptop`, `mobile` or `small`. Full-page versions end in `-full.jpg`.

---

## 1. Routes: what actually exists

| Requested route | Real implementation (verified) | Works? |
|---|---|---|
| Homepage | `/` (`Home` in `app.jsx`) | Yes |
| Main shop | `/shop` | Yes: 12 sample pairs |
| Men / Women / Kids | `/shop/men`, `/shop/women`, `/shop/kids` (gender presets) | Yes |
| Sports | `/shop/sports` (Running or Gym use) | Yes |
| Casual | `/shop/casual` (Casual and Sandals styles) | Yes |
| New arrivals / Sale | `/shop/new` (sorted newest), `/shop/sale` | Yes |
| Also present | `/shop/sneakers`, `/shop/everyday` (linked from the home page only), `/shop/saved` | Yes |
| Product detail | `/product/:id` | Yes; unknown id gives a 404 page |
| Search | **A dialog**, not a route. Opened from the header icon. | Yes |
| Shoe Finder | `/finder` | Yes |
| Wishlist | `/shop/saved`: the shop page filtered to saved items, kept in the browser's `localStorage` | Yes |
| Bag | **A drawer**, not a route. Kept in `localStorage` (`reelo-bag2`). | Yes |
| Checkout | **Step 2 of the bag drawer** | Yes |
| Order confirmation | **Step 3 of the bag drawer** ("Order placed"); disappears when closed | Yes |
| Our Story | **No page.** It's an anchor on the home page, `/#story`; the nav label is "About". | Section only |
| Visit Us | **No page.** It's an anchor on the home page, `/#visit`. | Section only |
| Admin | `/admin` (lazy-loaded; password sign-in) | Yes: sign-in screen captured; signed-in screens not captured in this audit |
| Unknown path | `NotFound`, served with HTTP 404 | Yes |

## 2. Visual audit summary (observed)

**Strengths worth keeping:**
- A confident, recognisable hero: the giant "FIND YOUR NEXT MOVE." with "MOVE." in orange, the outlined ghost word and the angled orange slab ([home-desktop.jpg](screenshots/home-desktop.jpg)).
- Consistent illustrations, strict palette use, and clear uppercase Space Grotesk headings.
- Clean product page layout with obvious size buttons; sold-out sizes are shown struck through and disabled ([product-desktop.jpg](screenshots/product-desktop.jpg)).
- A sticky mobile "Select size / Add to bag" bar.
- A filters drawer with a sticky "Show 12 pairs" button ([filters-drawer-mobile.jpg](screenshots/filters-drawer-mobile.jpg)).
- **No horizontal overflow** on any of the 61 captures.
- **No console errors**, except the expected 404 on the not-found page.
- Every route has exactly one H1, apart from the 404 page.

**Observed weaknesses** are in the findings table (section 5). The headline points:
- No real photography anywhere.
- A very long homepage, 8,048px on desktop and 10,127px on 390px mobile ([home-desktop-full.jpg](screenshots/home-desktop-full.jpg)).
- Placeholder-heavy trust areas ([visit-mobile.jpg](screenshots/visit-mobile.jpg)).
- A bare order confirmation ([confirmation-mobile.jpg](screenshots/confirmation-mobile.jpg)).
- Small tap targets in the bag.

## 3. Customer journeys

All journeys ran on the local sample store. Tap counts are for a 390px phone.

### A. First-time visitor: Home → category → product → size → bag
**Path:** Home → ☰ → Men → product card → size → Add to bag. That's **6 taps**, and the bag drawer opens automatically.

| Step | Observation |
|---|---|
| Home | The first screen shows the hero illustration and headline; "Explore collection" sits at about y=742 of 844, so it's just visible ([home-mobile.jpg](screenshots/home-mobile.jpg)). Categories need a scroll or the menu. |
| Category | Clear H1 ("Men's footwear"), pair count, and Filters and Sort side by side. Good. |
| Product | Gender/style line, name, price, a one-sentence description, colour swatches (the colour name shows only for the selected one), sizes, and a "Size guide" link. Delivery and Exchange are collapsed, and both read "[To be added]". |
| Size | Sold-out sizes are clearly disabled. "Add to bag" without a size scrolls to the sizes and says "Choose a size first." Good. |
| Bag | The drawer opens with a toast. Delivery shows "[To be confirmed]" and the total is labelled "Total before delivery". |

**Friction:**
- No real photos, and no fit or material information ("Materials and care: [To be added]").
- The line "Listed as available… Confirm your size with the shop." weakens confidence now that stock is actually tracked.

### B. Search-driven: Search → results → product → bag
**Path:** 🔍 → type → result → size → Add to bag. That's **4 taps** plus typing.
- Search opens with the cursor in the box (this was fixed in the earlier audit).
- It shows "New in" before typing and suggestion chips (Running, College, Office, Boots, Kids, Black).
- Matching works on word *beginnings* across name, style, use, gender and colour. "run" finds the running shoes; "loafer" gives 0 results with a helpful message ([search-noresult-mobile.jpg](screenshots/search-noresult-mobile.jpg)).
- **Friction:** no tolerance for typos or synonyms ("sneaker" vs "sneakers" is fine because of prefix matching, but "trainer" and "chappal" find nothing). Results show only an illustration, the style and the price, with no availability. Descriptions aren't searched.

### C. Guided discovery: Home → Shoe Finder → recommendation → product
**Path:** home teaser "Start the finder" → 4 answers → results → card. That's **6 taps**.
- The progress bar shows the answers so far, and "N pairs still in the running" gives live feedback. Good.
- When nothing matches exactly, it falls back to "closest pairs for your budget and size". Good.
- **Friction:**
  - Results don't explain *why* each pair matched.
  - A card's quick add uses the product's first colour.
  - The finder is only reachable from the home teaser and the "Find your pair" nav item, never from a product or category page where an undecided shopper is.

### D. Returning customer: Wishlist → product → bag
**Path on mobile:** ☰ → Saved → card → size → Add to bag. That's **5 taps**.
- **Friction:** the heart icon is in the header on desktop but **hidden on mobile**; the only route is the menu's "Saved" ([home-mobile.jpg](screenshots/home-mobile.jpg) vs [home-desktop.jpg](screenshots/home-desktop.jpg)).
- Saved items live only in this browser's `localStorage`, so they don't carry across devices. That's acceptable for a small shop, but it should be said.
- The empty state is clear: "No saved pairs yet. Tap the heart on any shoe…"

### E. Purchase: Bag → checkout → confirmation
**Path:** Proceed to checkout → name, mobile, pickup/delivery (and address) → Place order. That's **3 taps** plus 2 to 3 fields. It's short.

| Step | Observation |
|---|---|
| Checkout ([checkout-mobile.jpg](screenshots/checkout-mobile.jpg)) | No item summary on this step; the customer sees only "Total, paid in cash". The "Delivery address (if delivery)" field shows even when Pickup is selected. "Delivery charge is confirmed by the shop." |
| Validation ([checkout-error-mobile.jpg](screenshots/checkout-error-mobile.jpg)) | With Delivery and no address, the field gets an orange focus ring and the message "Add a delivery address." appears **below the total, as plain body text**: not tied to the field, not styled as an error. |
| Confirmation ([confirmation-mobile.jpg](screenshots/confirmation-mobile.jpg)) | "Order placed. Thank you. Your order number is 2. The shop will call you to confirm.", the order as plain text, and "Copy order". No shop phone or WhatsApp, no pickup timing, no "what happens next", no "continue shopping". Closing the drawer loses the confirmation for good. |
| Payment | Only cash: the server refuses anything else ("Only cash payment is available at the moment."). Bank transfer is not offered (see section 6). |

**Good:** duplicate-submit protection, sold-out lines blocked, price-change detection and honest copy.

### F. Store visitor: Home → store details → directions/contact
**Path:** ☰ → "Visit our store" (scrolls to `/#visit`) → "Get directions" opens Google Maps at the correct coordinates. That's **3 taps**.
- **Friction:**
  - Phone/WhatsApp, opening hours and email are all "[To be added]".
  - There's no tap-to-call or WhatsApp link, and the store photo is a placeholder ([visit-mobile.jpg](screenshots/visit-mobile.jpg)).
  - The map is an illustration, honestly labelled "Illustrative map. Opens Google Maps."
- From desktop, the "Visit our store" hero button and footer "Store details" both land mid-way down a 10,000px mobile page. There's no standalone page to share or find in search.

## 4. Competitive experience benchmark

Sites visited read-only on 18 Dec 2026. Claims about Nepal's market come from press and research summaries found during the benchmark; they were **not independently verified** and are marked as such.

| Pattern | Seen at | Use for REELO |
|---|---|---|
| One fit sentence beside the sizes ("runs true to size") | Adidas, Allbirds | High value, near-zero cost. The owner writes it per shoe from in-store experience. |
| Delivery/payment facts beside add-to-bag | Goldstar (free delivery, COD), New Balance (pickup, 2–5 days) | Put pickup, delivery and COD next to the button once the owner supplies the facts. |
| Store pickup as a named, visible option | Nike, New Balance | REELO's local advantage: "Pick up in Koteshwor". |
| "Best for" tags | New Balance, Allbirds | REELO already has `uses` data (Everyday, College, Office, School, Running, Gym, Outdoor, Play). Surface it as chips. |
| 4–5 consistent photo angles | All; Goldstar uses 4 | REELO already has 4 photo slots per product. |
| Fit FAQ at the bottom of category pages | Allbirds | Replaces some reassurance that reviews would give. Needs owner answers. |
| Sticky mobile bar (name, price, size) | Allbirds | REELO already has one. |
| Short origin line plus 3–4 benefits | Goldstar ("born in Nepal"), Adidas | REELO has "More than just shoes" and "Why shop at Reelo?". Make them specific (Koteshwor, the shop, the owner). |
| Size chart in the local convention | Goldstar and Campus use **UK** sizes | REELO uses **EU** only. Ask the owner which sizes the shop's boxes and customers use (open question). |
| Visible registration, address and phone in the footer | Goldstar | Trust signal. Nepal's E-Commerce Act 2024 registration is reported to be enforced *(not verified)*. Show the number if the shop has one. |

**Avoid:**
- Deep technical filters (too few products).
- Membership or points schemes.
- Countdown timers and fake urgency.
- Empty review widgets ("No reviews yet" signals nobody buys).
- Heavy client-only pages: Goldstar's listing failed with "Unable to load products right now" during the benchmark.

**Market context:**
- Cash on delivery remains the dominant preference in Nepal, driven by fear of fraud or non-delivery *(academic and press summaries, not verified)*.
- Chat ordering via WhatsApp, Viber and Instagram is common.
- Valley delivery is typically same-day to two days *(not verified)*.

**How REELO can be distinctive** (detail in the strategy document):
- Be the *Koteshwor* shoe shop, with a real storefront, real staff and directions from a known landmark.
- Organise by occasion (school, office, futsal, festival season, monsoon) rather than technology.
- Offer help only a physical shop can give: "message us your foot length", exchange in store.
- Keep the confident ink-and-orange sport look the site already has, without borrowing any global brand's visual codes.

## 5. Findings

Severity: **Critical** blocks a real launch or loses orders · **High** hurts conversion or trust for many visitors · **Medium** noticeable friction · **Low** polish.
Complexity: **S** under a day · **M** 1–3 days · **L** more than 3 days, or needs owner input or assets.

### 5a. Verified problems (observed in screenshots, measurements or code)

| ID | Page / component | Current behaviour | Problem | Customer impact | Business impact | Severity | Recommended solution | Cx |
|---|---|---|---|---|---|---|---|---|
| V-01 | All product, category and hero images (`Media`, `Art`) | Every image is a drawn SVG illustration; `imgs=0` on every captured page | Customers can't see the real shoe: material, finish, true colour | Can't judge quality or colour; doubt the shop is real | Low conversion; looks like a concept site | **Critical** (for launch) | Owner photo shoot per section 7 of the strategy, uploaded through the existing owner area slots | L (assets) |
| V-02 | Visit section, footer, product Delivery/Exchange, bag | Phone/WhatsApp, hours, email, delivery charge and timing, exchange policy and pickup timing are all `[To be added]` | No way to contact the shop; no policies | Can't ask a size question; unsure about cost and returns | Lost orders; COD refusals | **Critical** (for launch) | Owner supplies the facts; add tap-to-call and WhatsApp links. Placeholders stay until then. | S (once supplied) |
| V-03 | Checkout (`Bag`), `server/orders.ts` | Payment is cash only; the UI says "Total, paid in cash" | The owner has decided on COD **and bank transfer**; bank transfer isn't offered | Customers who prefer transfer can't choose it | Policy/implementation mismatch | **High** | Add a "Bank transfer" choice that shows the shop's account details *after* the order is placed (needs owner-supplied details, server allow-list change). See section 6. | M |
| V-04 | Order confirmation (bag step 3) | Order number, a plain text summary and "Copy order"; gone when the drawer closes | No next steps, no contact number, no timing, no way back | Uncertainty after paying nothing up front; can't find the order again | More "did my order go through?" calls; COD no-shows | **High** | A dedicated confirmation view: what happens next, shop contact, pickup or delivery facts, item list, "Continue shopping". Optionally a shareable WhatsApp text. | M |
| V-05 | Checkout form | No item summary; address shown for pickup too; validation message unstyled and far from the field | Extra doubt and confusion at the final step | Mistakes, abandonment | Fewer completed orders | **High** | Compact item summary; show the address only for delivery; inline error under the field with `aria-describedby` and error styling | S–M |
| V-06 | Header on mobile (≤ 700px) | The Saved (heart) icon is hidden; only reachable through the menu | Returning shoppers can't see or reach saved items quickly | Extra taps; the feature goes unnoticed | Lower return visits | **Medium** | Show the heart in the mobile header (5 icons fit at 375px at 40px each) or add a saved count to the menu | S |
| V-07 | Bag line items; dialog Close; header icons | Quantity −/+ 26×26px, "Remove" 37×24, Close 40×40, header icons 42×42, Size guide 63×24 | Below 44×44 on touch | Mis-taps when changing quantity | Friction at checkout | **Medium** | 44×44 tap areas (padding, not bigger icons) | S |
| V-08 | "About" / "Visit our store" | Anchors on the home page (`/#story`, `/#visit`), not pages | Hard to find, share or index; lands mid-page | Store visitors scroll a 10,000px page | Less local search visibility | **Medium** | Own routes `/about` and `/visit`; keep the home sections short as teasers | M |
| V-09 | Homepage | 8,048px desktop, 10,127px mobile; 3 product rails plus a featured pair repeat the same 12 products (e.g. Stride Volt in Trending, Featured and Sports) | Repetition dilutes; the store details are very far down | Scrolling fatigue | Weak path to key actions | **Medium** | Reduce to about 7 sections (see the page spec) | M |
| V-10 | Product page availability text | "Listed as available. Confirm your size with the shop." | Undermines confidence even though stock is now tracked per size | Doubt; extra call | Lower conversion | **Medium** | When stock is tracked: "In stock in EU 42 · Ember". Keep the confirmation call in "what happens next". | S |
| V-11 | Size guide | One generic EU → cm formula `(EU/1.5 − 1.5)` for every product, kids included; EU only | Not shoe-specific; no UK/US; kids' sizing approximate | Wrong size, exchange | Exchange cost | **Medium** | Owner-confirmed chart (EU/UK/cm) per size range, a fit note per shoe, and "try in store" | M (needs owner data) |
| V-12 | 404 page | `NotFound` uses `<h3>` with no `<h1>` | Heading structure gap | Screen reader users lack a page title | — | **Low** | Make the heading an H1 | S |
| V-13 | Listing card quick add | Always adds the product's **first colour** (`p.cols[0]`) | Colour isn't chosen or stated in the size picker | Wrong colour in the bag | Exchange or cancel | **Medium** | Colour dots on the card select the colour; the picker label says "Ember, choose a size" | S–M |
| V-14 | Search dialog | Prefix match only; descriptions not searched; no synonyms | "trainer", "chappal" and misspellings return nothing | Dead ends | Lost intent | **Low** | Synonym map (owner vocabulary, Nepali-English terms) and search descriptions. No new dependency needed. | S |
| V-15 | Bag and checkout | "Delivery [To be confirmed]", "Total before delivery" | The final price is unknown at order time | Hesitation | COD refusals at the door | **High** (resolved by the owner's charge decision) | Show the delivery charge, or rules by zone, once decided | S (once supplied) |
| V-16 | `src/style.css` | Button hover `#ff5f3f`; several off-palette greys (`#525a69`, `#3a4257`, etc.) | Breaks the "brand colours only" rule in small ways | — | Brand consistency | **Low** | Map them to tokens | S |
| V-17 | Announcement bar | Generic message; two lines (52px) on 390px | Uses prime space for no information | — | Missed space for delivery/COD facts | **Low** | Use it for one real fact once known (e.g. "Cash on delivery · Pickup in Koteshwor") | S |
| V-18 | Site-wide | No analytics or conversion measurement (verified: no analytics code in `src/`, `server/` or `index.html`) | Can't tell what works | — | Redesign decisions stay guesses | **High** | Privacy-friendly, cookie-less analytics (choice and cost need owner approval) plus order-funnel events | S–M |

### 5b. Potential problems (need further testing)

| ID | Area | Why it might be a problem | How to test |
|---|---|---|---|
| P-01 | Performance with real photos | Grids could load 12+ images of 600px each on mobile data | Lighthouse mobile and WebPageTest on 4G after the photo upload |
| P-02 | iOS Safari `<dialog>` drawers | Native dialog plus scroll locking can behave differently | Real iPhone test of bag, filters and search |
| P-03 | Screen reader flow through the bag drawer steps | Step changes inside one dialog may not be announced | NVDA and TalkBack walk-through |
| P-04 | Shared stock with the physical store | In-store sales must be entered by hand in the owner area; otherwise the site oversells | Owner process trial for one week |
| P-05 | Language | Some customers may prefer Nepali | Ask the owner and customers |
| P-06 | Sizing convention | Nepali competitors show UK sizes; REELO shows EU | Owner confirms what is printed on stock boxes |
| P-07 | Admin on a phone | The owner will likely manage orders on a phone; only the sign-in screen was captured here | Owner test of the order list and stock grid at 390px (the Playwright mobile test covers basics) |
| P-08 | Text over real photos | Hero and band text is currently on flat colour; photos may reduce contrast | Re-check contrast after the photo upload |

### 5c. Strategic opportunities

| ID | Opportunity | Why |
|---|---|---|
| S-01 | "Pick up in Koteshwor" as a headline benefit | Turns the physical shop into the advantage online-only sellers lack |
| S-02 | WhatsApp ordering and help (link only; no paid API) | Matches how Nepali shoppers already buy |
| S-03 | Occasion-led collections (school, office, futsal, festival, monsoon) | Distinctive and locally relevant; reuses the existing `uses` data |
| S-04 | Fit notes per shoe written by the owner | Replaces reviews honestly |
| S-05 | Kids and family focus: growing-feet sizing help, school shoes | A gap global brands don't fill locally |
| S-06 | Real store story: owner, shop, neighbourhood | Trust and identity, at no cost beyond photos |
| S-07 | Order status lookup by order number plus mobile | Cuts "where is my order" calls (needs a backend change) |

## 6. Business decisions vs implementation

The owner's current decisions, as given in the audit brief, are **business decisions, not proof of implementation**:

| Decision | Implementation today (verified) | Gap |
|---|---|---|
| Home delivery **and** store pickup | Both offered at checkout. Delivery is limited in copy to "Kathmandu Valley"; the charge is confirmed later by the shop. | Delivery area, charge and timing are undecided on the site (`[To be added]`). Is delivery outside the Valley allowed? (open question) |
| Cash on delivery **and** bank transfer | Cash only. `PAYMENT_METHODS` allows only `"cash"`; the UI says "paid in cash". | **Bank transfer is missing.** It needs the account details and confirmation process from the owner. Never show bank details before an order exists. eSewa/Khalti remain a later, separate step. |
| Exchange within 7 days | The site says "Exchange window and conditions: [to be added]" | The window is decided (7 days) but conditions (unworn? receipt? sale items?) are not. Per the brief, the placeholder stays until the owner supplies the full wording. |
| Contact by WhatsApp and phone | Placeholders only; no `tel:` or `wa.me` links anywhere | Needs the number(s). The confirmation says "the shop will call you" but gives the customer no number to call. |
| Online and physical store share stock | Per colour and size stock exists (`product_stock`), editable in the owner area; online orders decrement it | No link to in-store sales. Each in-store sale must be entered manually or the site will oversell (P-04). Consider a quick "Sold in store −1" control. |

**Missing content and assets:**
- **Photography:** product photos (4 angles × every colour), category images, storefront and interior photos, campaign images.
- **Contact:** phone, WhatsApp, email, opening hours, Instagram, Facebook.
- **Store information:** photo, landmark directions, parking, pickup hours.
- **Product information:** materials, care, fit notes, real sizes and stock, real prices. Today all 12 products are samples.
- **Policies:** delivery charge, timing and area; exchange conditions; bank transfer process.
- **Brand:** the "Juta" vs "Jutta" spelling (the Google Maps listing says "Jutta"); registration number if any.
- **Measurement:** no analytics or conversion events.

## 7. Open questions for the owner

1. "Reelo Juta Ghar" or "Reelo Jutta Ghar"?
2. EU or UK sizes: which do customers and boxes use?
3. Delivery outside Kathmandu Valley: yes or no? Charges and timing by zone?
4. Bank transfer: which account, and how is payment confirmed before dispatch or pickup?
5. Exchange conditions within the 7 days.
6. Same number for phone and WhatsApp? Opening hours?
7. Nepali language: needed at launch, later, or not at all?
8. Who enters in-store sales into the stock system, and when?
9. Analytics: willing to use a free or low-cost, privacy-friendly tool? (A paid choice needs approval.)
