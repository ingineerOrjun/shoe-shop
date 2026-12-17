# Staging: a private test copy of the shop

A staging site is a full copy of the shop with its **own** database, used only for testing.
Nothing on it touches the real shop. Set it up once, run the checks, and launch the real site only after they pass.

Everything here uses free plans. You create the accounts and keys yourself. Never paste keys into a chat, a ticket or the code:
they go only into Netlify's settings and into a local `.env.staging` file, which git ignores.

## 1. Supabase staging project (about 10 minutes)

1. At https://supabase.com create a **new project** named `reelo-staging`. Choose a region near Nepal (for example Mumbai).
   Use a new project, never the one you will use for the real shop.
2. Open **SQL Editor** → **New query**, paste all of `supabase/migrations/0001_init.sql`, and press **Run**.
3. New query again: paste all of `supabase/migrations/0002_inventory_security.sql` and press **Run**.
   Always run in this order: 0001, then 0002.
4. New query again: paste `supabase/checks/verify_schema.sql` and press **Run**.
   It changes nothing. **All 52 rows must show `ok = true`.** If any row says `false`, stop and send me the row names (not keys).
5. **Project Settings → API**: note the **Project URL** and the **service_role** key. Keep the key secret.

## 2. Netlify staging site (about 10 minutes)

1. Put the project on GitHub (a private repository is fine).
2. At https://app.netlify.com: **Add new site → Import an existing project**, pick the repository.
   Name the site so it contains `staging`, for example `reelo-staging` (address: `https://reelo-staging.netlify.app`).
3. Before the first deploy, under **Site configuration → Environment variables**, add:

| Variable | Value for staging |
| --- | --- |
| `SUPABASE_URL` | Project URL of the **staging** Supabase project |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key of the **staging** project |
| `ADMIN_PASSWORD` | A staging-only password, 16+ characters. Use a different one for the real shop. |
| `ADMIN_SESSION_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `SITE_URL` | `https://reelo-staging.netlify.app` (your staging address) |
| `SITE_NOINDEX` | `1`: keeps the staging site out of Google |
| `ORDER_LIMIT_PER_CONNECTION` | `100` while testing (the check places about 20 orders). Remove it afterwards. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Leave empty, or use a separate test chat |

   Never add `REELO_LOCAL_STORE`.
4. Deploy. Open the staging address: the shop should show no products yet (the database is empty).
5. Check the build log has no errors. If the site shows "Something went wrong", look at **Logs → Functions** for the reason.

## 3. Run the checks against staging (about 5 minutes)

1. In the project folder, create a file named `.env.staging` (git ignores it) containing:

   ```
   STAGING_URL=https://reelo-staging.netlify.app
   ADMIN_PASSWORD=<the staging password>
   SUPABASE_URL=<staging Project URL>
   SUPABASE_SERVICE_ROLE_KEY=<staging service_role key>
   ```

2. Run the database and inventory checks (about 50 checks, with the database read after every step):

   ```
   npm run staging:check
   ```

   It refuses to run if the address does not look like staging, or if the database holds any order it did not create.
   It ends with `N passed, 0 failed`. Share that output: it contains no keys.
3. Optional, for the sample products on staging: `npx tsx --env-file=.env.staging scripts/seed.ts`.
4. Walk through the site on your phone: browse, add a size to the bag, check out with a test name, then see the order in `/admin`.
5. When done: remove `ORDER_LIMIT_PER_CONNECTION` from staging's Netlify settings.

## What the checks cover

| # | Check | What is confirmed in the database afterwards |
| --- | --- | --- |
| 0 | Preflight | No real orders; content policy and frame protection on pages; owner API closed to visitors; wrong password refused; cookie flags |
| 1 | Product creation | Product row with regular and sale price; one stock row per colour × size, at 0 |
| 2 | Photo upload | Photo row saved; image served from Supabase storage; fake image refused |
| 3 | Stock per colour and size | Counts saved; shop sees "sold out" without counts; an edit based on an old count is refused |
| 4 | Successful order | Order and item rows; total from the database sale price; stock 3 → 2 |
| 5 | Unavailable or invalid size | Refused with a clear message; no order saved; stock unchanged |
| 6 | Duplicate submission | 3 identical submits → 1 order; stock taken once |
| 7–8 | Cancellation and restoration | Status cancelled; pairs returned once (even with two cancels at once); cannot reopen |
| 9 | Last pair, 10 customers at once | Exactly 1 order; stock 0, never negative; two-line orders all-or-nothing |
| 10 | Owner order management | Status moves new → confirmed → ready → delivered; visitors and unknown statuses refused |

The test product is deleted at the end. Test orders stay, named `STAGING TEST …`.
