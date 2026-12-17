// Staging verification: runs the 10 real-database checks against a STAGING site and reads the
// staging database directly after every step to confirm what changed.
//
//   npm run staging:check            (reads .env.staging, which is never committed)
//
// .env.staging needs:
//   STAGING_URL=https://reelo-staging.netlify.app     the staging site (its name must contain "staging",
//                                                      or be a Netlify deploy preview, or this computer)
//   ADMIN_PASSWORD=...                                 the STAGING site's owner password
//   SUPABASE_URL=... / SUPABASE_SERVICE_ROLE_KEY=...   the STAGING Supabase project (to read the database)
//
// Safety: it refuses to run if the database holds any order it did not create (so it cannot touch a shop
// with real customers), and checks that the site and these settings use the same database.
// It creates only products named "staging-test-..." and orders from "STAGING TEST", and deletes the test product at the end.
// The staging site needs ORDER_LIMIT_PER_CONNECTION=100 while this runs (it places about 20 orders).
import { randomUUID } from "node:crypto";

const BASE = (process.env.STAGING_URL ?? "").replace(/\/$/, "");
const PASSWORD = process.env.ADMIN_PASSWORD ?? "";
const TEST_NAME = "STAGING TEST";
const ID = "staging-test-" + Date.now().toString(36);
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));

function stop(msg: string): never { console.error("\nSTOPPED: " + msg); process.exit(2); }
if (!BASE) stop("Set STAGING_URL in .env.staging.");
const host = new URL(BASE).hostname;
const local = ["localhost", "127.0.0.1"].includes(host);
if (!local && !/staging|deploy-preview-\d+--/.test(host)) stop(`"${host}" does not look like a staging site. Use a site name containing "staging" or a deploy preview.`);
if (!local && !process.env.SUPABASE_URL) stop("Set the STAGING Supabase project's SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY so the database can be checked.");
if (local && !process.env.SUPABASE_URL) process.env.REELO_LOCAL_STORE = "1"; // a local run reads the same local data folder as the server
if (PASSWORD.length < 8) stop("Set the staging ADMIN_PASSWORD in .env.staging.");

const { getStore } = await import("../server/store/index.js");
const db = getStore();

let cookie = "";
let passed = 0, failed = 0;
const results: string[] = [];
function check(ok: boolean, what: string, detail = "") {
  ok ? passed++ : failed++;
  const line = `${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  (" + detail + ")" : ""}`;
  results.push(line);
  console.log(line);
}
async function api(path: string, opts: { method?: string; body?: unknown; form?: FormData; auth?: boolean } = {}) {
  const headers: Record<string, string> = { origin: BASE };
  if (opts.auth !== false && cookie) headers.cookie = cookie;
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(BASE + path, { method: opts.method ?? "GET", headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined) });
  const text = await res.text();
  let data: any = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}
const stockOf = async (colour: string, size: number) => (await db.getProduct(ID))?.stock.find(r => r.colour === colour && r.size === size)?.quantity;
const testOrders = async () => (await db.listOrders()).filter(o => o.customerName.startsWith(TEST_NAME));
let phoneSeq = 9_800_000_000 + Math.floor(Math.random() * 90_000_000);
const order = (items: object[], extra: object = {}) => ({
  name: `${TEST_NAME} ${randomUUID().slice(0, 6)}`, phone: String(phoneSeq++), fulfilment: "pickup", paymentMethod: "cash",
  items: items.map(i => ({ id: ID, ...i })), ...extra,
});
const section = (t: string) => console.log("\n" + t);

// ---------- 0. preflight ----------
section("0. Preflight");
const real = (await db.listOrders()).filter(o => !o.customerName.startsWith(TEST_NAME));
if (real.length) stop(`This database has ${real.length} order(s) not made by this script. It may be a live shop: not touching it.`);
check(true, `database is a ${db.kind === "supabase" ? "Supabase" : "local"} store with no real orders`);
const home = await fetch(BASE + "/");
check(home.status === 200, "home page loads", String(home.status));
check(/script-src 'self'/.test(home.headers.get("content-security-policy") ?? "") && home.headers.get("x-frame-options") === "DENY", "home page sends the content policy and frame protection");
const cat = await api("/api/catalog");
check(cat.status === 200 && Array.isArray(cat.data.products), "catalogue API answers", String(cat.status));
check(!/service_role|SUPABASE_SERVICE_ROLE_KEY/.test(JSON.stringify(cat.data)), "catalogue contains no server secrets");
check((await api("/api/admin/orders", { auth: false })).status === 401, "owner API refuses visitors");
check((await api("/api/admin/login", { method: "POST", body: { password: PASSWORD + "-wrong" } })).status === 401, "wrong owner password refused");
const login = await api("/api/admin/login", { method: "POST", body: { password: PASSWORD } });
if (login.status !== 200) stop(`Owner sign-in failed (${login.status}): ${login.data?.error ?? ""}`);
cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
const flags = login.headers.get("set-cookie") ?? "";
check(/HttpOnly/.test(flags) && /SameSite=Strict/.test(flags) && (local || /Secure/.test(flags)), "session cookie is HttpOnly, SameSite=Strict" + (local ? "" : ", Secure"));

try {
  // ---------- 1. product creation ----------
  section("1. Product creation");
  const created = await api(`/api/admin/products/${ID}`, { method: "PUT", body: { name: "Staging Test Shoe", style: "Running", type: "runner", price: 2500, salePrice: 2200, colours: ["Ember", "Midnight"], genders: ["Men"], uses: ["Gym"], sizes: [40, 41], description: "Created by the staging check. Deleted at the end.", available: true, isNewProduct: true } });
  check(created.status === 200, "owner creates a product", String(created.status));
  const p1 = await db.getProduct(ID);
  check(p1?.price === 2500 && p1?.salePrice === 2200, "database: product saved with regular and sale price");
  check(p1?.stock.length === 4 && p1.stock.every(r => r.quantity === 0), "database: 4 stock rows (2 colours x 2 sizes), all 0", JSON.stringify(p1?.stock));
  if (!p1) stop("The product created through the site is not in the database these settings point to. The site and .env.staging use different databases.");
  check((await api(`/api/admin/products/${ID}`, { method: "PUT", body: { name: "x", price: 1 }, auth: false })).status === 401, "visitors cannot change products");

  // ---------- 2. photo upload ----------
  section("2. Product photo upload");
  const form = new FormData();
  form.append("large", new Blob([PNG], { type: "image/png" }), "large.png");
  form.append("small", new Blob([PNG], { type: "image/png" }), "small.png");
  const up = await api(`/api/admin/photos/p-${ID}`, { method: "POST", form });
  check(up.status === 201, "owner uploads a photo", String(up.status));
  const ph = (await db.listPhotos()).find(x => x.slot === "p-" + ID);
  check(!!ph, "database: photo row saved");
  if (ph) {
    const img = await fetch(new URL(ph.url, BASE));
    check(img.status === 200 && /image\/png/.test(img.headers.get("content-type") ?? ""), "photo is served as an image", `${img.status} ${img.headers.get("content-type")}`);
  }
  const fake = new FormData();
  fake.append("large", new Blob(["<script>alert(1)</script>"], { type: "image/png" }), "x.png");
  fake.append("small", new Blob(["<script>alert(1)</script>"], { type: "image/png" }), "y.png");
  check((await api(`/api/admin/photos/p-${ID}`, { method: "POST", form: fake })).status === 400, "a non-image named .png is refused");

  // ---------- 3. colour and size inventory ----------
  section("3. Colour and size inventory");
  const set = await api(`/api/admin/products/${ID}/stock`, { method: "PUT", body: { changes: [
    { colour: "Ember", size: 40, quantity: 3, expected: 0 }, { colour: "Ember", size: 41, quantity: 1, expected: 0 },
    { colour: "Midnight", size: 40, quantity: 0, expected: 0 }, { colour: "Midnight", size: 41, quantity: 2, expected: 0 },
  ] } });
  check(set.status === 200, "owner sets stock per colour and size", String(set.status));
  check(await stockOf("Ember", 40) === 3 && await stockOf("Ember", 41) === 1 && await stockOf("Midnight", 40) === 0 && await stockOf("Midnight", 41) === 2, "database: counts match 3 / 1 / 0 / 2");
  const pub = await api(`/api/catalog?fresh=${Date.now()}`);
  const mine = pub.data.products?.find((x: any) => x.id === ID);
  check(mine?.soldOut?.includes("Midnight|40") && !JSON.stringify(mine).includes("quantity"), "shop sees Midnight 40 as sold out, and no counts");
  check((await api(`/api/admin/products/${ID}/stock`, { method: "PUT", body: { changes: [{ colour: "Ember", size: 40, quantity: 9, expected: 1 }] } })).status === 409, "a stock edit based on an old count is refused");
  check(await stockOf("Ember", 40) === 3, "database: refused edit changed nothing");

  // ---------- 4. successful order ----------
  section("4. Successful customer order");
  const before4 = (await testOrders()).length;
  const ok = await api("/api/orders", { method: "POST", body: order([{ col: "Ember", size: 40, q: 1, price: 1 }], { expectedTotal: 2200 }) });
  check(ok.status === 201 && ok.data.total === 2200, "order placed; total from the database sale price, not the browser", `${ok.status} total ${ok.data?.total}`);
  const o4 = (await testOrders()).find(o => o.number === ok.data?.number);
  check(!!o4 && o4.status === "new" && o4.items[0]?.unitPrice === 2200 && o4.items[0]?.quantity === 1, "database: order row and item saved");
  check(await stockOf("Ember", 40) === 2, "database: Ember 40 went from 3 to 2");
  check((await testOrders()).length === before4 + 1, "database: exactly one new order");

  // ---------- 5. invalid or unavailable size ----------
  section("5. Invalid or unavailable size");
  const before5 = (await testOrders()).length;
  const soldOut = await api("/api/orders", { method: "POST", body: order([{ col: "Midnight", size: 40, q: 1 }]) });
  check(soldOut.status === 400 && /sold out/.test(soldOut.data?.error ?? ""), "sold-out size refused with a clear message", soldOut.data?.error);
  check((await api("/api/orders", { method: "POST", body: order([{ col: "Ember", size: 39, q: 1 }]) })).status === 400, "unlisted size refused");
  check((await api("/api/orders", { method: "POST", body: order([{ col: "Ember", size: 41, q: 2 }]) })).status === 400, "more pairs than in stock refused");
  check((await testOrders()).length === before5 && await stockOf("Ember", 41) === 1 && await stockOf("Midnight", 40) === 0, "database: no order saved, stock unchanged");

  // ---------- 6. duplicate submission ----------
  section("6. Duplicate order submission");
  const before6 = (await testOrders()).length;
  const body6 = order([{ col: "Midnight", size: 41, q: 1 }], { idempotencyKey: randomUUID() });
  const dup = await Promise.all([1, 2, 3].map(() => api("/api/orders", { method: "POST", body: body6 })));
  const numbers = new Set(dup.map(d => d.data?.number));
  check(dup.every(d => d.status === 200 || d.status === 201) && numbers.size === 1, "three identical submissions return one order", dup.map(d => d.status).join(","));
  check((await testOrders()).length === before6 + 1 && await stockOf("Midnight", 41) === 1, "database: one order, Midnight 41 went from 2 to 1");

  // ---------- 7 + 8. cancellation and stock restoration ----------
  section("7-8. Order cancellation and stock restoration");
  const target = (await testOrders()).find(o => o.number === ok.data?.number)!;
  const cancel = await Promise.all([1, 2].map(() => api(`/api/admin/orders/${target.id}`, { method: "PATCH", body: { status: "cancelled" } })));
  check(cancel.every(c => c.status === 200), "owner cancels (twice at the same moment)");
  check((await testOrders()).find(o => o.id === target.id)?.status === "cancelled", "database: order is cancelled");
  check(await stockOf("Ember", 40) === 3, "database: Ember 40 back to 3, returned once");
  const reopen = await api(`/api/admin/orders/${target.id}`, { method: "PATCH", body: { status: "new" } });
  check(reopen.status === 409 && await stockOf("Ember", 40) === 3, "a cancelled order cannot be reopened; stock unchanged");

  // ---------- 9. concurrent orders for the last pair ----------
  section("9. Concurrent orders for the last available pair");
  check(await stockOf("Ember", 41) === 1, "Ember 41 has exactly 1 pair");
  const before9 = (await testOrders()).length;
  const race = await Promise.all(Array.from({ length: 10 }, () => api("/api/orders", { method: "POST", body: order([{ col: "Ember", size: 41, q: 1 }]) })));
  const codes = race.map(r => r.status);
  if (codes.includes(429)) console.log("  note: some orders hit the hourly limit. Set ORDER_LIMIT_PER_CONNECTION=100 on staging while testing.");
  check(codes.filter(c => c === 201).length === 1, "10 customers at once: exactly 1 order succeeds", codes.join(","));
  check(codes.filter(c => c !== 201).every(c => c === 400 || c === 409), "the other 9 are told it sold out");
  check(await stockOf("Ember", 41) === 0, "database: Ember 41 is 0, never negative");
  check((await testOrders()).length === before9 + 1, "database: exactly one new order");
  // All or nothing across lines
  await api(`/api/admin/products/${ID}/stock`, { method: "PUT", body: { changes: [{ colour: "Midnight", size: 40, quantity: 1 }, { colour: "Ember", size: 40, quantity: 5 }] } });
  const pair = await Promise.all(Array.from({ length: 4 }, () => api("/api/orders", { method: "POST", body: order([{ col: "Ember", size: 40, q: 1 }, { col: "Midnight", size: 40, q: 1 }]) })));
  check(pair.filter(r => r.status === 201).length === 1 && await stockOf("Midnight", 40) === 0 && await stockOf("Ember", 40) === 4, "two-line orders racing: one wins, the others take nothing");

  // ---------- 10. admin order management ----------
  section("10. Admin order management");
  const list = await api("/api/admin/orders");
  check(list.status === 200 && list.data.some((o: any) => o.number === ok.data?.number), "owner sees orders");
  const live = (await testOrders()).find(o => o.status === "new")!;
  for (const s of ["confirmed", "ready", "delivered"]) {
    const r = await api(`/api/admin/orders/${live.id}`, { method: "PATCH", body: { status: s } });
    check(r.status === 200 && (await testOrders()).find(o => o.id === live.id)?.status === s, `order moves to "${s}"; database agrees`);
  }
  check((await api(`/api/admin/orders/${live.id}`, { method: "PATCH", body: { status: "new" }, auth: false })).status === 401, "visitors cannot change an order");
  check((await api(`/api/admin/orders/${live.id}`, { method: "PATCH", body: { status: "bogus" } })).status === 400, "unknown status refused");
} finally {
  // ---------- clean up ----------
  section("Clean up");
  const del = await api(`/api/admin/products/${ID}`, { method: "DELETE" });
  check(del.status === 200 && !(await db.getProduct(ID)) && !(await db.listPhotos()).some(x => x.slot.startsWith("p-" + ID)), "test product and its photo deleted");
  console.log(`  Test orders stay in the staging database, named "${TEST_NAME} …". Delete them in Supabase if you like.`);
  await api("/api/admin/logout", { method: "POST" });
}

console.log(`\n${passed} passed, ${failed} failed  (${db.kind} database, ${BASE})`);
process.exit(failed ? 1 : 0);
