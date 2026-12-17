# REELO JUTA GHAR — Page Redesign Specification

Status: **proposal, not implemented.** The design language is defined in [BRAND_EXPERIENCE_STRATEGY.md](BRAND_EXPERIENCE_STRATEGY.md), and the finding IDs (V-xx, P-xx, S-xx) refer to [UX_AUDIT.md](UX_AUDIT.md).

Each page below is marked:
- **Keep:** works today and should stay.
- **Change:** proposed.
- **Needs owner:** real content or decisions the owner must supply. Until then the `[To be added]` placeholders stay.

Nothing here invents prices, policies, reviews or claims.

---

## 1. Homepage `/`

- **Purpose:** introduce REELO in five seconds and send people to the right shoes or to the store.
- **Customer intent:** "What do they sell, is it my style, is it real, where is it?"
- **Conversion objective:** the click-through rate into a category or product. Secondary: "Get directions" or a call.

**Layout and section hierarchy.** This takes the page from 12 sections to about 7, roughly 4,500px tall on desktop, down from 8,048px (V-09).

1. **Announcement bar.**
   - *Change:* one line of real facts once known, e.g. "Pickup in Koteshwor · Cash on delivery". *Needs owner.*
   - Until then, keep the current line.
2. **Hero.**
   - *Keep:* the headline, the ghost word, the orange slab and the two buttons ("Explore collection", "Visit our store").
   - *Change:* when a campaign photo exists, it replaces the illustration on the right. On mobile, reduce the illustration height so "Explore collection" sits well above the fold. Today it sits at about y=742 of 844.
   - *Keep:* tap-only featured-shoe switching, with no autoplay.
3. **Shop by category.**
   - *Keep:* six tiles.
   - *Change:* use the same neutral stage colour for every tile, fed by real photos. Put Men and Women first and largest, then Sports, Casual, Sneakers and Kids.
4. **The latest moves.**
   - *Keep:* one rail with Trending / New arrivals / On sale tabs.
   - *Change:* add "View all" to the matching `/shop/...` page, and show 1.6 cards on mobile.
5. **Occasion strip** (S-03).
   - *New:* four tiles that reuse existing `uses` data: School, Office, Sport, Everyday. Each links to a filtered shop page.
   - This replaces today's two large bands and their two duplicate rails.
6. **Featured pair.**
   - *Keep:* the existing block with one product.
   - *Change:* choose a product that isn't already in the rail above.
7. **Store and trust.**
   - *Change:* merge "Why shop at Reelo?", "More than just shoes" and the Visit section into one block: a storefront photo, the address, hours, phone/WhatsApp buttons, "Get directions", and three short facts (pickup, delivery, exchange).
   - Link out to `/about` and `/visit` (V-08). *Needs owner:* the photo, hours, phone and policies.
8. **Finder teaser.** *Keep*, but make it smaller and place it before the footer.
9. **Footer.**
   - *Keep:* the structure.
   - *Change:* add tap-to-call and WhatsApp links and the registration number, if any. Remove the separate "Stay in step" section until social links exist, and put social links in the footer instead. *Needs owner.*

- **Visual direction:** Midnight hero, ivory body, one Midnight store block, and orange only on primary buttons and sale badges.
- **Main interactions:** category tiles, rail tabs, quick view (desktop), wishlist hearts, Directions, Call, WhatsApp.
- **Mobile behaviour:**
  - Hero text first, with a shorter shoe stage.
  - Category tiles in a 2-column grid.
  - Rails scroll sideways with a peek of the next card.
  - The store block stacks: photo, facts, buttons.
- **Required real content:** campaign or hero photo, category photos, storefront photo, contact details, policies.
- **States:**
  - Loading: the server already embeds the catalogue in the HTML, so there's no spinner on first load. *Keep.*
  - Error: "The shop could not load" with Reload. *Keep*, and add the shop phone once known.
  - Empty catalogue (0 products, as on the current live site): hide the rails and show "New stock is on its way. Visit us in Koteshwor." with the store block.

## 2. Shop and category pages `/shop`, `/shop/:preset`

- **Purpose:** help the shopper narrow down to a handful of pairs.
- **Customer intent:** "Show me men's running shoes in my size under NPR 4,000."
- **Conversion objective:** the product-page click rate, and the use of the size filter.

**Layout:**
- *Keep:* breadcrumb, H1, pair count, a Filters button and a Sort select on mobile, a filter rail on desktop, and a 3-column grid.
- *Change:*
  - **Chips for active filters** under the toolbar, each removable, with "Clear all". Today only a count shows (`Filters 1`).
  - **Size filter first** for returning shoppers, and remember the last chosen size for the session (in local storage, with no account needed).
  - **Occasion ("Best for") filter** from the existing `uses` data.
  - Category intro line: one sentence per preset. *Needs owner* if it makes claims; otherwise neutral copy.
  - **Fit FAQ** at the bottom of category pages: 3–4 questions the owner answers (e.g. "Do kids' sizes run big?"). *Needs owner.*

- **Visual direction:** calm. The grid is the hero, filters are text and 1px lines, and no boxes.
- **Mobile behaviour:**
  - *Keep* the filter drawer with its sticky "Show N pairs".
  - *Change:* make the filter drawer section headings tappable rows at least 44px tall. Today the summary rows are 19px tall (V-07 family).
- **Required content:** real products with real sizes and stock.
- **States:**
  - Empty after filtering: *Keep* "No pairs match these filters" and "Show all footwear". *Add* the most restrictive filter as a one-tap removal ("Remove EU 45").
  - Empty saved list: *Keep* the message.
  - Sample-data notice: *Keep* it (it disappears automatically when no sample products remain).

## 3. Product listing cards (component)

- **Purpose:** let the shopper compare quickly, and add to the bag when the size is known.
- **Layout, top to bottom:**
  - A 4:5 image (photo, otherwise the illustration), with the second view on hover (desktop).
  - Badges at top left: at most 2.
  - The heart at top right, with a 44×44 tap area.
  - Name, then price (with the old price struck through if on sale).
  - **Colour dots** (new; tapping one changes the image and the quick-add colour, V-13).
  - "EU 38–44".
  - "Add to bag", which opens a size picker labelled "Ember: choose a size".
- **Remove:** the separate "Sneakers, 3 colours" line. The dots convey the colours, and the style appears in the breadcrumb or filters.
- **Unavailable:** a muted full-width label on the image, with "Unavailable" on the button (as today).
- **Mobile:** a 2-column grid; the quick-view button stays hidden on touch (*keep*).
- **Do not add:** stars, review counts, "X sold", "only N left".

## 4. Product detail `/product/:id`

- **Purpose:** answer every buying question and take the order.
- **Customer intent:** "Is it right for me, is my size here, what does it really cost, how do I get it, can I swap it?"
- **Conversion objective:** add-to-bag rate.

**Layout (desktop: two columns, gallery left; mobile: stacked):**
1. Gallery.
   - *Keep:* 4 views with thumbnails.
   - *Change:* swipe between views on mobile, pinch or tap to zoom on photos, and the thumbnail row scrolls horizontally.
2. Breadcrumb.
   - *Change:* "Home / Men / Running / Stride Volt". Today it's "Home / Footwear / …".
3. Name (H1), then the price, then the `% off` badge if on sale.
4. **"Best for" chips** from `uses` (S-03), e.g. Running, Gym.
5. Colour.
   - *Keep:* swatches.
   - *Change:* show the colour name on every swatch's label, and switch the gallery to that colour's photos once they exist.
6. Size.
   - *Keep:* buttons with sold-out sizes disabled and struck through.
   - *Change:* a **fit note** line above the buttons, e.g. "Runs true to size". *Needs owner per product*; hide the line when empty.
   - *Change:* the "Size guide" link opens a chart with EU, UK and cm, confirmed by the owner (V-11).
7. Stock line (V-10).
   - When a size is selected and in stock: "EU 42 in stock · Ember".
   - Otherwise: "Choose a size to check stock".
   - *Keep:* the "confirm with the shop" message, but move it into the order "what happens next" text.
8. **Add to bag** (primary) and the heart.
9. **Fulfilment facts**, directly under the button. These are three short lines with icons:
   - "Pick up in Koteshwor: [pickup timing]".
   - "Delivery: [area / charge / timing]".
   - "Exchange: [conditions]".

   *Needs owner.* Each shows its `[To be added]` placeholder until supplied.
10. **"Questions? Call or WhatsApp"**: two buttons once the number exists (S-02). *Needs owner.*
11. Accordions: Product information (materials and care: *needs owner*), Delivery, Exchange. *Keep.*
12. "You may also like". *Keep*; prefer the same category or style.

- **Mobile behaviour:**
  - *Keep* the sticky bar with name, price and size, plus "Select size" or "Add to bag".
  - *Add* a WhatsApp icon to the sticky bar once a number exists.
- **Required content:** photos for every colour, materials, care, fit notes, real stock, the size chart.
- **States:**
  - Unavailable product: "Not available right now", plus "Ask in store" with the phone once known.
  - All sizes sold out in a colour: "Sold out in Ember. Try Midnight." with a link to switch colour.
  - Unknown product: *Keep* the 404 page.

## 5. Search (dialog)

- **Purpose:** take the shopper from a word to the right pair in 2 taps.
- **Layout:**
  - *Keep:* the autofocused input, suggestion chips, "New in" before typing, and the results list.
  - *Change:*
    - Add a **synonym list** (e.g. trainer → running/sneakers, chappal → sandals, school → school). *Needs owner input* for local terms.
    - Search the description too.
    - Each result shows a thumbnail, name, price and "Sold out" where relevant.
    - Add "See all N results" leading to `/shop` with a query (needs a small route addition).
    - Show the 4 most recent searches, stored locally.
- **Mobile:** full-screen sheet, with the input fixed at the top and the keyboard-safe area respected.
- **States:**
  - No results: *Keep* the message, and *add* "Try Running, Office or Kids", "Ask the shop", and a link to the Finder.

## 6. Shoe Finder `/finder`

- **Purpose:** guide undecided shoppers.
- **Layout:**
  - *Keep:* 4 steps with the progress bar, the live "N pairs still in the running", and the fallback to the closest match.
  - *Change:*
    - Step 1 asks **who it's for** (Men / Women / Kids) before category. Gender is the biggest filter, and today it isn't asked.
    - Results explain the match, e.g. "Matches: Running · under NPR 4,000 · EU 42".
    - Results pre-select the chosen size when the shopper opens the product (a URL parameter).
    - Offer the finder from empty filter results and from the search no-results state.
- **Mobile:** options are 2-column buttons at least 44px tall (*keep*).
- **States:**
  - No matches: *Keep* "Nothing fits that budget and size yet", and *add* "Ask the shop" (phone or WhatsApp).

## 7. Wishlist `/shop/saved`

- **Purpose:** a quick return to considered pairs.
- **Change:**
  - Show the heart in the mobile header with its count (V-06).
  - Add one line explaining "Saved on this phone only". This is honest and avoids confusion across devices.
  - Hide the full filter set on this page when fewer than 6 items are saved.
  - If a saved product is sold out or removed, show it greyed out with "No longer available" rather than silently dropping it.
- **States:**
  - Empty: *Keep* "No saved pairs yet. Tap the heart on any shoe to keep it here." and *add* links to New arrivals.

## 8. Bag (drawer)

- **Purpose:** review and commit.
- **Layout:**
  - *Keep:* line items (thumbnail, name, colour, size, quantity, Remove, price), subtotal, delivery line, total, "Proceed to checkout" and "Continue shopping".
  - *Change:*
    - Quantity buttons and Remove get 44×44 tap areas (V-07).
    - The delivery line shows the real rule once known (V-15). Until then: "Delivery: [To be confirmed]" (*keep*).
    - Add a fulfilment preview under the total: "Pickup in Koteshwor or delivery. Choose at checkout."
    - Add a "Payment: cash on delivery or pickup · bank transfer" line, but **only once bank transfer is implemented** (V-03).
- **States:**
  - Empty: *Keep* "Your bag is empty" and "Explore collection".
  - Sold-out line: *Keep* the warning, *add* a "Choose another size" link.

## 9. Checkout (bag step 2)

- **Purpose:** collect the minimum needed to fulfil the order.
- **Layout:**
  1. Compact **order summary**, collapsible: items × quantity and the total (V-05).
  2. Name. Mobile number (`inputmode="numeric"`, with the hint "We'll call to confirm").
  3. **How do you want it?**: two large radio cards instead of a select. "Pick up in Koteshwor" or "Delivery". The address field **appears only for delivery**.
  4. **Payment**: radio cards. "Cash (on pickup or delivery)" and "Bank transfer (details shown after you order)". *The second needs the backend change and owner details* (V-03).
  5. Total. The delivery charge line follows the owner's rule.
  6. Place order (primary) and "Back to bag" (text, 44px tall).
- **Errors:** shown under each field with error colour, an icon and `aria-describedby`, and focus moves to the first error. *Keep* the server-side checks and their messages.
- **Mobile:** a single column, with the "Place order" button sticky at the bottom of the drawer.
- **States:**
  - Placing: *Keep* "Placing order" with the button disabled.
  - Network failure: *Keep* the "Order not sent yet" fallback with "Copy order", and *add* the shop phone or WhatsApp once known.

## 10. Order confirmation

- **Purpose:** reassure the customer and set expectations.
- **Change** (V-04):
  - Keep it inside the drawer, but also store the last order locally, so "Your last order #N" can be reopened from the bag icon until it's dismissed.
- **Layout:**
  1. "Order #N placed" with a checkmark.
  2. **What happens next:** "The shop will call [mobile] to confirm" (*keep*), then pickup ("Collect at Sahyoginagar Marga, Koteshwor: [hours]") or delivery ("[timing]").
  3. Payment: cash, or bank transfer instructions with the account details (*needs owner*).
  4. Items list with thumbnails and the total.
  5. Buttons:
     - "Call the shop", "WhatsApp the shop" (sends the order text; *needs the number*).
     - "Get directions" (for pickup).
     - "Copy order" (*keep*).
     - "Continue shopping".
- **Note:** no fake delivery dates. Show timing only from owner-supplied rules.

## 11. Our Story `/about` (new route; content from the current `#story` section)

- **Purpose:** identity and trust.
- **Layout:**
  1. A hero with a real photo of the shop or owner. *Needs owner.*
  2. The current story text, *kept* until the owner rewrites it. *Needs owner* for history, founding year and owner name, and **don't invent any of these**.
  3. "Why shop at Reelo?": the 4 current points, *kept*.
  4. The neighbourhood: Koteshwor, with a photo.
  5. Link to Visit.
- **Navigation:** the "About" nav item goes here. The home page keeps a short teaser.
- **SEO:** its own title and description in `seo.js`, plus a sitemap entry.

## 12. Visit Us `/visit` (new route; content from the current `#visit` section)

- **Purpose:** get people into the shop, or on the phone.
- **Layout:**
  1. H1 "Visit Reelo Juta Ghar". The spelling must be confirmed.
  2. **Action row:** Get directions (*keep*, Google Maps link), Call, WhatsApp. *Needs the number.*
  3. Address with the plus code (*keep*), and landmark directions such as "from Koteshwor Chowk…" (*needs owner*).
  4. Opening hours as a table (*needs owner*).
  5. Storefront photo (*needs owner*). The illustrated map is *kept* and stays labelled as illustrative. A live embedded map is optional and needs a CSP change; avoid it unless the owner wants it.
  6. Pickup, Delivery and Exchange (*keep*, with placeholders).
- **SEO:** the existing ShoeStore JSON-LD (in `seo.js`) moves or is duplicated here. Add `telephone` and `openingHours` only when real.
- **States:** none beyond placeholders. It's a static page.

---

### Cross-page states checklist

| State | Today (verified) | Target |
|---|---|---|
| First load | Catalogue embedded in the HTML; no spinner | Keep |
| Catalogue error | "The shop could not load" with Reload (seen live on Netlify) | Add the shop phone once known |
| Empty catalogue | Live site: 0 products shows empty rails | Friendly "new stock coming" block |
| Image fails | Falls back to the illustration (`Media` `onError`) | Keep |
| Offline at checkout | "Order not sent yet" with Copy order | Add the call/WhatsApp fallback |
| 404 | Message and "Show all footwear" (no H1) | Use an H1 |
