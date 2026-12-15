# Prompt to give Claude Code

Open a terminal in an empty folder, copy this whole `reelo-clone` folder into it, run `claude`, then paste everything below the line.

---

I want to turn the prototype in `./source` into a real, deployable website for REELO JUTA GHAR, a footwear shop in Koteshwor, Kathmandu. Read `./source` first, then `./BRAND.md`. The prototype was built as a single-file Claude Artifact (React 18 from a CDN, esbuild, plain CSS) and I like its design, so keep the look, layout, copy and behaviour.

## Do this in order

1. **Scaffold** a Vite + React 18 + TypeScript project in the current folder. Move the code in `./source` into `src/` as components (`app.jsx`, `ui.jsx`, `shop.jsx`, `brand.jsx`, `data.js`, `art.js`, `style.css`). Keep the visual output identical. Run it and compare with `source/reference-build.html` (open it in a browser) at 1440px and 390px wide.
2. **Replace the hash routing** (`#shop`, `#p-volt`, `#finder`) with React Router paths (`/shop`, `/product/volt`, `/finder`), and keep working links for the existing category presets.
3. **Remove the Claude Artifact runtime pieces.** The prototype calls `window.claude.use("db" | "user" | "assets")` and loads photos from `/_blob/<id>`. Those only exist inside Claude Artifacts. Replace them:
   - Products: move `data.js` to a database (start with SQLite via Prisma, or Supabase if I prefer) with tables for products, colours, sizes and orders.
   - Photos: real image upload to storage (Supabase Storage or Cloudinary) with per-product, per-view images. Keep the drawn shoes as the fallback when no photo exists.
   - Orders: a real `POST /api/orders` that saves the order and notifies the shop. Validate server side (name, Nepali mobile number matching `9XXXXXXXXX`, delivery address when delivery is chosen, quantities 1 to 9, prices read from the database and not trusted from the browser).
   - Owner area: a password-protected `/admin` page to add and edit products, upload photos, mark availability, set sale prices, and view and update orders (new, confirmed, ready, delivered, cancelled).
4. **Keep what works:** filters (category, gender, size, price, colour, availability), sorting, quick view, product page with four views and size guide, wishlist, bag drawer saved in localStorage, the four-step "Find your perfect pair" finder, mobile filter drawer, sticky mobile add-to-bag, keyboard-friendly dialogs, `prefers-reduced-motion`.
5. **SEO and sharing:** per-page titles and descriptions, Open Graph image, `sitemap.xml`, `robots.txt`, and product structured data (JSON-LD) using only real product data.
6. **Quality bar:** no horizontal scroll at 375, 390, 430, 768 and 1440px; Lighthouse performance and accessibility above 90 on mobile; lazy-load images; no console errors. Add Playwright tests for: filter and sort, add to bag, checkout validation, order creation, and the finder.
7. **Deployment:** give me exact steps for Vercel (or Netlify) plus the environment variables I need, and a README for running locally.

## Rules

- Do not invent facts. Keep every `[to be added]` placeholder until I supply the real value (phone, hours, delivery charge, exchange policy, social links). Never add fake reviews, ratings, certifications or "authorized seller" claims.
- Sample products in `data.js` are demonstration data. Put them in a seed script, clearly marked as sample, so I can delete them.
- Do not add colours beyond the brand palette in `BRAND.md`.
- Payments: cash on pickup or delivery only for now. Leave a clean place to add eSewa and Khalti later, but do not integrate them yet.
- Ask me before choosing paid services. Work in small steps and commit after each.

Start by reading the files, then show me a short plan before you write code.
