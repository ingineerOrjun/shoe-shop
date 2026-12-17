# Reelo Juta Ghar website

The website for REELO JUTA GHAR, a footwear shop on Sahyoginagar Marga, Koteshwor, Kathmandu.
Customers browse and filter shoes, save favourites, and place cash orders for pickup or delivery.
The owner manages products, photos and orders at `/admin`.

- **Front end:** React 18 + Vite + React Router. The design comes from the prototype in `source/`.
- **Back end:** Netlify Functions (`netlify/functions/`) that run the code in `server/`.
- **Database and photos:** Supabase (Postgres + Storage), free tier.
- **New-order alerts:** a Telegram bot, free.
- **Payments:** cash on pickup or delivery. `server/payments.ts` explains where eSewa and Khalti go later.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```powershell
npm install
copy .env.example .env
npm run dev
```

Open http://localhost:5173. Without Supabase settings the site uses a local test database in `.data/`.
On first start it is filled with the **sample** products. To sign in at http://localhost:5173/admin,
set `ADMIN_PASSWORD` in `.env` first.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with the API, at http://localhost:5173 |
| `npm run build` | Production build into `dist/` |
| `npm start` | Serves the production build locally, like Netlify, at http://localhost:4173 |
| `npm test` | Playwright tests. They use their own throwaway database in `.data-test/`. |
| `npm run typecheck` | TypeScript check |
| `npm run seed` | Adds the sample products to the database in use |
| `npm run seed:remove` | Deletes all sample products and their photos. Your own products stay. |
| `npm run og-image` | Redraws `public/og-image.png`, the picture shown when a link is shared |

The first time you run the tests, install the test browser: `npx playwright install chromium`.
If Windows blocks that browser, use Microsoft Edge instead: `$env:PW_CHANNEL="msedge"; npm test`.

## Sample data

The 12 products in `scripts/sample-products.ts` are **made up** for demonstration. They are marked as samples:

- The shop shows "Demonstration collection" and "sample" notes while any sample product exists.
- Sample products stay out of the sitemap, get `noindex`, and get no Google product data.

Delete them in `/admin` (Products → "Delete all sample products") or with `npm run seed:remove`.

Sample products come with **sample stock** (4 pairs of each colour and size, a few sold out) so the "sold out" display can be seen.
It is not real stock.

## Stock

Stock is kept per colour and size. In `/admin` → Products → Edit, the **Stock** grid shows pairs in the shop for each one.

- An order takes its pairs off straight away. Two customers can never buy the same last pair: the database takes stock and saves
  the order in one step, and refuses the order if any line is short.
- Cancelling an order puts its pairs back, once. A cancelled order cannot be reopened (ask the customer to order again).
- Shoppers see only "sold out" on a colour and size, never the count. A product with no pairs at all shows as unavailable.
- If an order changes a count while you are editing it, saving tells you to reload instead of overwriting the sale.
- New products and new sizes or colours start at 0 pairs: enter the real counts after saving.

## Placeholders still to fill

These show as `[to be added]` on the site until you supply the real details: phone and WhatsApp,
opening hours, email, delivery charge and timing, exchange policy, materials and care, Instagram
and Facebook links, store photo, and real product photos, prices and sizes.
The store details are in `src/app.jsx` (Visit section and footer) and `src/brand.jsx` (social links).

Also confirm the spelling of the shop name: the site uses "Juta Ghar", while the Google Maps listing says "Jutta Ghar".

## Deploy to Netlify (free plan)

Set up and pass the **staging** checks in [STAGING.md](STAGING.md) first, then repeat these steps for the real shop.

### 1. Supabase: database and photo storage

1. Create a free account at https://supabase.com and a **New project**. Choose a region near Nepal (for example Mumbai).
2. Open **SQL Editor**, paste the whole of `supabase/migrations/0001_init.sql`, and press **Run**.
   This creates the tables and the public `photos` storage bucket.
   Then do the same with `supabase/migrations/0002_inventory_security.sql` (stock, order limits, duplicate protection,
   sign-in attempt tracking). Run the files in order; each is safe to run again. Run new migration files **before** deploying the code that needs them.
3. Open **Project Settings → API** and copy:
   - **Project URL**: this is `SUPABASE_URL`.
   - **service_role** key (under "Project API keys"): this is `SUPABASE_SERVICE_ROLE_KEY`.
     Keep it secret. It belongs only in Netlify's environment variables.
4. Optional: to start with the sample products, put both values in your local `.env` and run `npm run seed`.

On the free plan, Supabase pauses a project after a week with no activity. Opening the site or `/admin` wakes it up.
If the shop is quiet for long stretches, the paid plan avoids this. Ask before switching.

### 2. Telegram: new-order messages (optional)

1. In Telegram, message **@BotFather**, send `/newbot`, and follow the steps. Copy the token: this is `TELEGRAM_BOT_TOKEN`.
2. Start a chat with your new bot (or add it to the shop's group) and send it any message.
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and find `"chat":{"id": ...}`.
   That number is `TELEGRAM_CHAT_ID`. Group IDs start with `-`.

Without these two settings, orders are still saved and appear in `/admin`. Only the message is skipped.

### 3. Netlify

1. Put this folder in a GitHub repository.
2. At https://app.netlify.com choose **Add new site → Import an existing project** and pick the repository.
   `netlify.toml` already sets the build command (`npm run build`) and the publish folder (`dist`).
3. Before the first deploy, open **Site configuration → Environment variables** and add:

| Variable | Required | Value |
| --- | --- | --- |
| `SUPABASE_URL` | yes | From Supabase step 3 |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | From Supabase step 3. Keep it secret. |
| `ADMIN_PASSWORD` | yes | The owner's password for `/admin`. At least 12 characters (sign-in stays off otherwise); 16+ recommended. Changing it signs out every device. |
| `ADMIN_SESSION_SECRET` | yes | 32+ random characters. Make one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `SITE_URL` | yes | The public address, e.g. `https://reelo.netlify.app` or your own domain. Used for share links, the sitemap and Telegram messages. |
| `TELEGRAM_BOT_TOKEN` | no | From Telegram step 1 |
| `TELEGRAM_CHAT_ID` | no | From Telegram step 3 |
| `SITE_NOINDEX` | no | `1` on staging or test sites: keeps them out of search engines. Never on the real shop. |
| `ORDER_LIMIT_PER_CONNECTION` | no | Orders allowed per hour from one internet connection. Default 5. |
| `ORDER_LIMIT_PER_PHONE` | no | Orders allowed per hour for one mobile number (cancelled ones not counted). Default 3. |

Never set `REELO_LOCAL_STORE` on Netlify. It allows the local JSON file store and relaxed development settings,
and only the local dev server, tests, `npm start` and `npm run seed` use it. Without Supabase settings a deployed site
shows an error instead of quietly running on sample data.

4. Deploy. Then open `https://<your site>/admin`, sign in, and add products and photos.
5. Optional: add your own domain under **Domain management**, update `SITE_URL`, and redeploy.
6. Submit `https://<your site>/sitemap.xml` in Google Search Console.

Changing an environment variable takes effect only after a redeploy (**Deploys → Trigger deploy**).

## Quality checks

Measured on the production build (`npm run build` then `npm start`), Lighthouse mobile, December 2026:

| Page | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| / | 91 | 98 | 100 | 100 |
| /product/volt | 95 | 98 | 100 | 63* |
| /finder | 96 | 98 | 100 | 100 |

\* Sample products are deliberately set to `noindex`, so search engines don't list made-up shoes. Real products score 100.

Re-check after deploying, on the live address: `npx lighthouse https://<your site>/ --form-factor=mobile --view`.

## How it fits together

```
src/            the site (React). app.jsx, ui.jsx, shop.jsx, brand.jsx, data.js, art.js, style.css come from the prototype
  admin.jsx     owner area at /admin, loaded only when opened
  seo.js        page titles, descriptions and structured data (used by browser and server)
server/
  api.ts        every /api route, /sitemap.xml and /robots.txt
  orders.ts     order checks: name, 9XXXXXXXXX mobile, address for delivery, 1-9 pairs, prices from the database
  catalog.ts    product checks for the owner area
  auth.ts       owner sign-in (password + signed HttpOnly cookie)
  notify.ts     Telegram message
  payments.ts   cash only; notes for eSewa and Khalti
  pages.ts      fills each page with title, share tags, structured data and the catalogue
  store/        supabase.ts (production) and local.ts (JSON file for development and tests)
netlify/functions/
  api.ts        /api/*
  pages.ts      every page; static files are served first
supabase/migrations/0001_init.sql   database schema
supabase/migrations/0002_inventory_security.sql   stock, order limits, duplicates, sign-in attempts
scripts/        sample products, seed, local production server, share image
tests/          Playwright tests
source/         the original prototype, kept for reference
```

Photos are resized in the owner's browser to a large (1600px) and a small (600px) WebP before upload.
The site uses the small one in cards and the large one elsewhere. When a slot has no photo, the drawn shoe shows instead.

Product and page answers are cached by Netlify's CDN for up to a minute. Changes in `/admin` clear that cache straight away.
