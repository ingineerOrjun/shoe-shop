// All /api routes. Runs on Netlify Functions in production and inside the Vite dev server locally.
import { getStore } from "./store/index.js";
import { InputError, isValidSlot, parseProduct, toClient } from "./catalog.js";
import { buildOrder, orderText } from "./orders.js";
import { notifyShop } from "./notify.js";
import { adminConfigured, clearCookie, isAdmin, loginBlocked, loginFailed, loginSucceeded, passwordMatches, sameOrigin, sessionCookie } from "./auth.js";
import { ORDER_STATUSES, type ImageFile, type OrderStatus } from "./types.js";
import { sitemap, robots } from "./seo.js";

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
const problem = (error: string, status = 400, field?: string) => json({ error, field }, status);

/** Lets the CDN keep public catalogue answers for a minute, tagged so admin changes can clear them */
const CDN_CACHE = { "cache-control": "public, max-age=0, must-revalidate", "netlify-cdn-cache-control": "public, durable, s-maxage=60, stale-while-revalidate=600", "netlify-cache-tag": "catalog" };

async function purgeCatalog() {
  if (!process.env.NETLIFY) return;
  try { const { purgeCache } = await import("@netlify/functions"); await purgeCache({ tags: ["catalog"] }); }
  catch (e) { console.warn("[cache] purge failed:", (e as Error).message); }
}

async function readJson(req: Request, limit = 32_000) {
  const text = await req.text();
  if (text.length > limit) throw new InputError("The request is too large.");
  try { return JSON.parse(text); } catch { throw new InputError("The request could not be read."); }
}

const IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png"];
async function imageFile(v: FormDataEntryValue | null, max: number): Promise<ImageFile> {
  if (!v || typeof v === "string") throw new InputError("Choose a photo to upload.");
  if (!IMAGE_TYPES.includes(v.type)) throw new InputError("Use a JPEG, PNG or WebP photo.");
  if (v.size > max) throw new InputError("The photo is too large. Try a smaller one.");
  return { bytes: new Uint8Array(await v.arrayBuffer()), type: v.type as ImageFile["type"] };
}

export async function catalog() {
  const store = getStore();
  const [products, photos] = await Promise.all([store.listProducts(), store.listPhotos()]);
  return { products: products.map(toClient), photos: Object.fromEntries(photos.map(p => [p.slot, { url: p.url, thumb: p.thumb }])) };
}

export async function handle(req: Request, clientIp = "local"): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const m = req.method;
  try {
    const store = getStore();

    // ---------- public ----------
    if (path === "/api/catalog" && m === "GET") return json(await catalog(), 200, CDN_CACHE);
    if (path === "/sitemap.xml" && m === "GET") {
      return new Response(sitemap((process.env.SITE_URL || url.origin).replace(/\/$/, ""), await store.listProducts()), { headers: { "content-type": "application/xml; charset=utf-8", ...CDN_CACHE } });
    }
    if (path === "/robots.txt" && m === "GET") {
      return new Response(robots((process.env.SITE_URL || url.origin).replace(/\/$/, "")), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
    }
    let hit = path.match(/^\/api\/products\/([a-z0-9-]+)$/);
    if (hit && m === "GET") {
      const p = await store.getProduct(hit[1]);
      return p ? json(toClient(p), 200, CDN_CACHE) : problem("Not found", 404);
    }
    if (path === "/api/orders" && m === "POST") {
      if (!sameOrigin(req)) return problem("Orders must be placed on the website.", 403);
      const body = await readJson(req);
      if (body?.website) return problem("The order could not be placed.", 400); // hidden field that only bots fill in
      const order = await store.createOrder(await buildOrder(body, store));
      const notified = await notifyShop(order);
      return json({ number: order.number, total: order.total, text: orderText(order), notified }, 201);
    }
    hit = path.match(/^\/api\/files\/([\w.-]+)$/);
    if (hit && m === "GET" && store.kind === "local") {
      const f = await (store as any).readFile(hit[1]);
      return f ? new Response(f.bytes, { headers: { "content-type": f.type, "cache-control": "public, max-age=31536000, immutable" } }) : problem("Not found", 404);
    }

    // ---------- owner area ----------
    if (!path.startsWith("/api/admin")) return problem("Not found", 404);
    if (m !== "GET" && !sameOrigin(req)) return problem("Blocked: the request did not come from this site.", 403);

    if (path === "/api/admin/session" && m === "GET") return json({ signedIn: isAdmin(req), configured: adminConfigured(), store: store.kind });
    if (path === "/api/admin/login" && m === "POST") {
      if (!adminConfigured()) return problem("Set ADMIN_PASSWORD (8 or more characters) on the server first.", 503);
      const wait = loginBlocked(clientIp);
      if (wait) return problem(`Too many attempts. Try again in ${Math.ceil(wait / 60)} minutes.`, 429);
      const { password } = await readJson(req);
      if (!passwordMatches(password)) {
        loginFailed(clientIp);
        await new Promise(r => setTimeout(r, 600));
        return problem("That password is not right.", 401, "password");
      }
      loginSucceeded(clientIp);
      return json({ signedIn: true }, 200, { "set-cookie": sessionCookie(req) });
    }
    if (path === "/api/admin/logout" && m === "POST") return json({ signedIn: false }, 200, { "set-cookie": clearCookie(req) });
    if (!isAdmin(req)) return problem("Sign in to continue.", 401);

    if (path === "/api/admin/products" && m === "GET") return json(await store.listProducts());
    if (path === "/api/admin/products/remove-samples" && m === "POST") {
      const removed = await store.deleteSampleProducts();
      await purgeCatalog();
      return json({ removed });
    }
    hit = path.match(/^\/api\/admin\/products\/([a-z0-9-]+)$/);
    if (hit && m === "PUT") {
      const body = await readJson(req);
      const existing = await store.getProduct(hit[1]);
      if (body?.isNewProduct && existing) return problem("A product with this link name already exists. Choose another.", 409, "id");
      const input = parseProduct({ ...body, id: hit[1] }, existing);
      const saved = await store.saveProduct(input);
      await purgeCatalog();
      return json(saved);
    }
    if (hit && m === "DELETE") {
      await store.deleteProduct(hit[1]);
      await purgeCatalog();
      return json({ deleted: hit[1] });
    }
    hit = path.match(/^\/api\/admin\/photos\/([a-z0-9-]+)$/);
    if (hit && (m === "POST" || m === "DELETE")) {
      const slot = hit[1];
      if (!isValidSlot(slot)) return problem("Unknown photo place.", 400);
      if (m === "DELETE") { await store.deletePhoto(slot); await purgeCatalog(); return json({ deleted: slot }); }
      const form = await req.formData();
      const photo = await store.savePhoto(slot, await imageFile(form.get("large"), 3_000_000), await imageFile(form.get("small"), 1_000_000));
      await purgeCatalog();
      return json(photo, 201);
    }
    if (path === "/api/admin/orders" && m === "GET") return json(await store.listOrders());
    hit = path.match(/^\/api\/admin\/orders\/([0-9a-f-]{36})$/);
    if (hit && m === "PATCH") {
      const { status } = await readJson(req);
      if (!ORDER_STATUSES.includes(status)) return problem("Unknown order status.");
      const order = await store.updateOrderStatus(hit[1], status as OrderStatus);
      return order ? json(order) : problem("Order not found.", 404);
    }
    return problem("Not found", 404);
  } catch (e) {
    if (e instanceof InputError) return problem(e.message, 400, e.field);
    console.error("[api]", m, path, e);
    return problem("Something went wrong on our side. Please try again, or call the shop.", 500);
  }
}
