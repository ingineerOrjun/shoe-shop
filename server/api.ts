// All /api routes. Runs on Netlify Functions in production and inside the Vite dev server locally.
import { getStore } from "./store/index.js";
import { InputError, isValidSlot, parseProduct, toClient } from "./catalog.js";
import { orderLimits, buildOrder, idempotencyKey, orderText, soldOutMessage } from "./orders.js";
import { notifyShop } from "./notify.js";
import { LOGIN_LIMIT, LOGIN_WINDOW_MS, MIN_PASSWORD, adminConfigured, clearCookie, clientHash, isAdmin, passwordMatches, sameOrigin, sessionCookie } from "./auth.js";
import { ORDER_STATUSES, StoreRefusal, type ImageFile, type OrderStatus, type StockChange, type Store } from "./types.js";
import { sitemap, robots } from "./seo.js";
import { SECURITY_HEADERS } from "./headers.js";
import { localMode } from "./runtime.js";

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SECURITY_HEADERS, ...headers } });
const problem = (error: string, status = 400, field?: string) => json({ error, field }, status);

/** Lets the CDN keep public catalogue answers for a minute, tagged so admin changes can clear them */
const CDN_CACHE = { "cache-control": "public, max-age=0, must-revalidate", "netlify-cdn-cache-control": "public, durable, s-maxage=60, stale-while-revalidate=600", "netlify-cache-tag": "catalog" };

async function purgeCatalog() {
  if (localMode()) return; // nothing is cached locally
  try { const { purgeCache } = await import("@netlify/functions"); await purgeCache({ tags: ["catalog"] }); }
  catch (e) { console.warn("[cache] purge failed:", (e as Error).message); }
}

async function readJson(req: Request, limit = 32_000) {
  // Only real JSON requests: plain HTML forms on other sites cannot send this type
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) throw new InputError("The request could not be read.");
  const text = await req.text();
  if (text.length > limit) throw new InputError("The request is too large.");
  try { return JSON.parse(text); } catch { throw new InputError("The request could not be read."); }
}

/** The file's real type from its first bytes; the type the browser declares is not trusted */
export function sniffImage(b: Uint8Array): ImageFile["type"] | null {
  const at = (i: number, ...v: number[]) => v.every((x, n) => b[i + n] === x);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}
async function imageFile(v: FormDataEntryValue | null, max: number): Promise<ImageFile> {
  if (!v || typeof v === "string") throw new InputError("Choose a photo to upload.");
  if (v.size > max) throw new InputError("The photo is too large. Try a smaller one.");
  const bytes = new Uint8Array(await v.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) throw new InputError("Use a JPEG, PNG or WebP photo.");
  return { bytes, type };
}

/** Owner stock edit: [{colour, size, quantity, expected?}] */
function parseStock(body: any): StockChange[] {
  const list = Array.isArray(body?.changes) ? body.changes : null;
  if (!list || !list.length || list.length > 500) throw new InputError("Nothing to save.");
  const whole = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100_000;
  return list.map((c: any) => {
    if (typeof c?.colour !== "string" || !Number.isInteger(c?.size)) throw new InputError("Unknown colour or size.");
    if (!whole(c.quantity)) throw new InputError("Enter a whole number of pairs, 0 or more.", "stock");
    if (c.expected !== undefined && !whole(c.expected)) throw new InputError("Reload the page and try again.");
    return { colour: c.colour, size: c.size, quantity: c.quantity, ...(c.expected !== undefined ? { expected: c.expected } : {}) };
  });
}

/** Turns a refusal from the store into a message the customer or owner can act on */
async function refusal(e: StoreRefusal, store: Store): Promise<Response> {
  switch (e.code) {
    case "out_of_stock": {
      const [id, colour, size] = e.detail.split("|");
      const p = await store.getProduct(id);
      const left = p?.stock.find(r => r.colour === colour && r.size === Number(size))?.quantity ?? 0;
      return problem(p ? soldOutMessage(p, colour, Number(size), left) : "One of the shoes in your bag has just sold out.", 409, "stock");
    }
    case "rate_limited":
      return problem("Several orders were just placed from this phone or connection. Please call the shop to place another.", 429);
    case "stock_changed":
      return problem("An order changed this stock while you were editing. Reload to see the new counts, then save again.", 409, "stock");
    case "bad_transition":
      return problem("A cancelled order cannot be reopened: its pairs are already back in stock. Ask the customer to order again.", 409, "status");
    default:
      return problem("That colour or size is not listed for this product. Reload and try again.", 400);
  }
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
    // robots.txt needs no database, so it keeps working even when the database is down
    if (path === "/robots.txt" && m === "GET") {
      return new Response(robots((process.env.SITE_URL || url.origin).replace(/\/$/, "")), { headers: { ...SECURITY_HEADERS, "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
    }
    const store = getStore();

    // ---------- public ----------
    if (path === "/api/catalog" && m === "GET") return json(await catalog(), 200, CDN_CACHE);
    if (path === "/sitemap.xml" && m === "GET") {
      return new Response(sitemap((process.env.SITE_URL || url.origin).replace(/\/$/, ""), await store.listProducts()), { headers: { ...SECURITY_HEADERS, "content-type": "application/xml; charset=utf-8", ...CDN_CACHE } });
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
      const { order, duplicate } = await store.createOrder(await buildOrder(body, store), {
        idempotencyKey: idempotencyKey(body.idempotencyKey), clientHash: clientHash(clientIp), ...orderLimits(),
      });
      // A repeat of the same checkout gets the first order back and does not message the shop again
      if (!duplicate) await purgeCatalog(); // sizes may have sold out
      const notified = duplicate ? true : await notifyShop(order);
      return json({ number: order.number, total: order.total, text: orderText(order), notified, duplicate }, duplicate ? 200 : 201);
    }
    hit = path.match(/^\/api\/files\/([\w.-]+)$/);
    if (hit && m === "GET" && store.kind === "local") {
      const f = await (store as any).readFile(hit[1]);
      return f ? new Response(f.bytes, { headers: { "content-type": f.type, "cache-control": "public, max-age=31536000, immutable" } }) : problem("Not found", 404);
    }

    // ---------- owner area ----------
    if (!path.startsWith("/api/admin")) return problem("Not found", 404);
    if (m !== "GET" && !sameOrigin(req)) return problem("Blocked: the request did not come from this site.", 403);

    if (path === "/api/admin/session" && m === "GET") {
      const signedIn = isAdmin(req);
      return json({ signedIn, configured: adminConfigured(), ...(signedIn ? { store: store.kind } : {}) });
    }
    if (path === "/api/admin/login" && m === "POST") {
      if (!adminConfigured()) return problem(`Set ADMIN_PASSWORD (${MIN_PASSWORD()} or more characters) on the server first.`, 503);
      // Counted in the database, so the limit holds across every server instance
      const who = clientHash(clientIp);
      if (await store.countLoginFailures(who, Date.now() - LOGIN_WINDOW_MS) >= LOGIN_LIMIT) {
        return problem(`Too many attempts. Try again in ${LOGIN_WINDOW_MS / 60_000} minutes.`, 429);
      }
      const { password } = await readJson(req, 1_000);
      if (!passwordMatches(password)) {
        await store.recordLoginFailure(who);
        await new Promise(r => setTimeout(r, 600));
        return problem("That password is not right.", 401, "password");
      }
      await store.clearLoginFailures(who);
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
    const stockHit = path.match(/^\/api\/admin\/products\/([a-z0-9-]+)\/stock$/);
    if (stockHit && m === "PUT") {
      if (!(await store.getProduct(stockHit[1]))) return problem("Product not found.", 404);
      await store.setStock(stockHit[1], parseStock(await readJson(req, 64_000)));
      await purgeCatalog();
      return json(await store.getProduct(stockHit[1]));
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
      if (order && status === "cancelled") await purgeCatalog(); // pairs went back on sale
      return order ? json(order) : problem("Order not found.", 404);
    }
    return problem("Not found", 404);
  } catch (e) {
    if (e instanceof InputError) return problem(e.message, 400, e.field);
    if (e instanceof StoreRefusal) { try { return await refusal(e, getStore()); } catch { /* fall through */ } }
    console.error("[api]", m, path, e);
    return problem("Something went wrong on our side. Please try again, or call the shop.", 500);
  }
}
