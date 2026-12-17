// Security tests. Most call the real request handler (server/api.ts) in this process with a throwaway
// local database in .data-unit/, so each test can act as a different client address.
// No Supabase project, no real credentials and no customer data are used.
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { adminLogin } from "./helpers";

const H = "http://unit.test";
const PASSWORD = "unit-test-password-123";
let handle: (req: Request, ip?: string) => Promise<Response>;

test.beforeAll(async () => {
  for (const k of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "ORDER_LIMIT_PER_CONNECTION", "ORDER_LIMIT_PER_PHONE", "SITE_URL"]) delete process.env[k];
  Object.assign(process.env, { REELO_LOCAL_STORE: "1", LOCAL_DATA_DIR: ".data-unit", ADMIN_PASSWORD: PASSWORD, ADMIN_SESSION_SECRET: "u".repeat(40) });
  rmSync(".data-unit", { recursive: true, force: true });
  ({ handle } = await import("../server/api.ts"));
});

interface Call { method?: string; body?: unknown; ip?: string; cookie?: string; origin?: string | null; type?: string; raw?: BodyInit }
async function call(path: string, { method = "GET", body, ip = "10.0.0.1", cookie, origin = H, type = "application/json", raw }: Call = {}) {
  const headers: Record<string, string> = {};
  if (origin) headers.origin = origin;
  if (cookie) headers.cookie = cookie;
  if (body !== undefined && type) headers["content-type"] = type;
  const res = await handle(new Request(H + path, { method, headers, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) }), ip);
  return { status: res.status, headers: res.headers, data: await res.json().catch(() => null) as any };
}
async function login(ip = "10.9.9.9") {
  const res = await handle(new Request(H + "/api/admin/login", { method: "POST", headers: { origin: H, "content-type": "application/json" }, body: JSON.stringify({ password: PASSWORD }) }), ip);
  expect(res.status).toBe(200);
  return res.headers.getSetCookie()[0].split(";")[0];
}
let phoneSeq = 9800000100;
const order = (items: object[], extra: object = {}) => ({ name: "Test Customer", phone: String(phoneSeq++), fulfilment: "pickup", paymentMethod: "cash", items, ...extra });
const pace40 = [{ id: "pace", col: "Steel", size: 40, q: 1 }];

test.describe("owner area is closed to customers", () => {
  test("every owner action needs a valid session", async () => {
    const attempts: [string, string, unknown][] = [
      ["GET", "/api/admin/products", undefined],
      ["GET", "/api/admin/orders", undefined],
      ["PUT", "/api/admin/products/pace", { name: "Hacked", price: 1 }],
      ["PUT", "/api/admin/products/pace/stock", { changes: [{ colour: "Steel", size: 40, quantity: 999 }] }],
      ["DELETE", "/api/admin/products/pace", undefined],
      ["POST", "/api/admin/products/remove-samples", undefined],
      ["PATCH", "/api/admin/orders/00000000-0000-4000-8000-000000000000", { status: "delivered" }],
      ["DELETE", "/api/admin/photos/hero", undefined],
    ];
    const forged = ["reelo_admin=9999999999999.forged", `reelo_admin=${Date.now() + 3600_000}.AAAA`, "reelo_admin=", "reelo_admin=1.2.3"];
    for (const [method, path, body] of attempts) {
      expect((await call(path, { method, body })).status, `${method} ${path} without a session`).toBe(401);
      for (const cookie of forged) expect((await call(path, { method, body, cookie })).status, `${method} ${path} with ${cookie}`).toBe(401);
    }
    // Nothing changed
    const p = (await call("/api/products/pace")).data;
    expect(p).toMatchObject({ name: "Pace Runner", price: 3490 });
  });

  test("a session signed with another key, or one that outlives 12 hours, is refused", async () => {
    const { createHmac } = await import("node:crypto");
    const exp = String(Date.now() + 3600_000);
    const wrongKey = createHmac("sha256", "not-the-secret".repeat(3)).update(exp).digest("base64url");
    expect((await call("/api/admin/products", { cookie: `reelo_admin=${exp}.${wrongKey}` })).status).toBe(401);
    // A real session's signature cannot be moved onto a later expiry
    const real = await login();
    const mac = real.split(".")[1];
    expect((await call("/api/admin/products", { cookie: `reelo_admin=${Date.now() + 100 * 3600_000}.${mac}` })).status).toBe(401);
    expect((await call("/api/admin/products", { cookie: real })).status).toBe(200);
  });

  test("changing the password ends existing sessions", async () => {
    const cookie = await login();
    expect((await call("/api/admin/orders", { cookie })).status).toBe(200);
    process.env.ADMIN_PASSWORD = PASSWORD + "-new";
    try { expect((await call("/api/admin/orders", { cookie })).status).toBe(401); }
    finally { process.env.ADMIN_PASSWORD = PASSWORD; }
    expect((await call("/api/admin/orders", { cookie })).status).toBe(200);
  });

  test("cross-site requests and non-JSON bodies are blocked even with a session", async () => {
    const cookie = await login();
    const body = { changes: [{ colour: "Steel", size: 40, quantity: 50 }] };
    expect((await call("/api/admin/products/pace/stock", { method: "PUT", body, cookie, origin: "https://evil.example" })).status).toBe(403);
    expect((await call("/api/orders", { method: "POST", body: order(pace40), origin: "https://evil.example" })).status).toBe(403);
    // A plain HTML form can only send text/plain or form data: refused
    expect((await call("/api/admin/products/pace/stock", { method: "PUT", body, cookie, type: "text/plain" })).status).toBe(400);
    expect((await call("/api/orders", { method: "POST", body: order(pace40), type: "text/plain" })).status).toBe(400);
  });

  test("the session answer does not reveal server details to visitors", async () => {
    const r = await call("/api/admin/session");
    expect(r.data).toEqual({ signedIn: false, configured: true });
  });
});

test.describe("password guessing", () => {
  test("five wrong passwords lock that connection out, even with the right password", async () => {
    const ip = "10.66.0.1";
    for (let i = 0; i < 5; i++) {
      expect((await call("/api/admin/login", { method: "POST", body: { password: "guess-" + i }, ip })).status).toBe(401);
    }
    const blocked = await call("/api/admin/login", { method: "POST", body: { password: PASSWORD }, ip });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("set-cookie")).toBeNull();
    // Another connection is not affected
    expect((await call("/api/admin/login", { method: "POST", body: { password: PASSWORD }, ip: "10.66.0.2" })).status).toBe(200);
  });

  test("the session cookie is HttpOnly, SameSite=Strict and limited to /api", async () => {
    const res = await handle(new Request(H + "/api/admin/login", { method: "POST", headers: { origin: H, "content-type": "application/json" }, body: JSON.stringify({ password: PASSWORD }) }), "10.66.0.3");
    const c = res.headers.getSetCookie()[0];
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Strict");
    expect(c).toContain("Path=/api");
    expect(c).toMatch(/Max-Age=43200/);
  });
});

test.describe("orders cannot be abused", () => {
  test("one connection can place at most 5 orders an hour", async () => {
    const ip = "10.77.0.1";
    // Different sizes, so stock (4 pairs of each sample size) is not what stops the sixth order
    for (let i = 0; i < 5; i++) expect((await call("/api/orders", { method: "POST", body: order([{ id: "breeze", col: "Tan", size: 36 + i, q: 1 }]), ip })).status).toBe(201);
    const sixth = await call("/api/orders", { method: "POST", body: order([{ id: "breeze", col: "Tan", size: 42, q: 1 }]), ip });
    expect(sixth.status).toBe(429);
    expect(sixth.data.error).toMatch(/call the shop/);
    expect((await call("/api/orders", { method: "POST", body: order([{ id: "breeze", col: "Tan", size: 43, q: 1 }]), ip: "10.77.0.2" })).status).toBe(201);
  });

  test("one phone number can place at most 3 orders an hour", async () => {
    const phone = "9811111111";
    for (let i = 0; i < 3; i++) expect((await call("/api/orders", { method: "POST", body: { ...order(pace40), phone }, ip: `10.78.0.${i}` })).status).toBe(201);
    const fourth = await call("/api/orders", { method: "POST", body: { ...order(pace40), phone }, ip: "10.78.0.9" });
    expect(fourth.status, fourth.data?.error).toBe(429);
  });

  test("sending the same checkout twice creates one order and takes stock once", async () => {
    const cookie = await login();
    const before = (await call("/api/admin/products", { cookie })).data.find((p: any) => p.id === "ridge").stock.find((r: any) => r.colour === "Tan" && r.size === 42).quantity;
    const body = order([{ id: "ridge", col: "Tan", size: 42, q: 2 }], { idempotencyKey: "5b0d3a52-6f1e-4c55-9a4e-0d6a3f2b9c11" });
    const [a, b] = await Promise.all([call("/api/orders", { method: "POST", body, ip: "10.79.0.1" }), call("/api/orders", { method: "POST", body, ip: "10.79.0.1" })]);
    const c = await call("/api/orders", { method: "POST", body, ip: "10.79.0.1" });
    expect([a.status, b.status].sort()).toEqual([200, 201]);
    expect(c.status).toBe(200);
    expect(new Set([a.data.number, b.data.number, c.data.number]).size).toBe(1);
    const after = (await call("/api/admin/products", { cookie })).data.find((p: any) => p.id === "ridge").stock.find((r: any) => r.colour === "Tan" && r.size === 42).quantity;
    expect(after).toBe(before - 2);
  });

  test("prices, quantities and totals come from the server", async () => {
    const r = await call("/api/orders", { method: "POST", body: order([{ id: "pace", col: "Steel", size: 41, q: 2, price: 1, total: 1 }], { total: 1, unitPrice: 1 }), ip: "10.80.0.1" });
    expect(r.status).toBe(201);
    expect(r.data.total).toBe(2 * 3490);
    for (const q of [0, -1, 1.5, 10, "2", null]) {
      expect((await call("/api/orders", { method: "POST", body: order([{ id: "pace", col: "Steel", size: 41, q }]), ip: "10.80.0.2" })).status, `q=${q}`).toBe(400);
    }
    // The bag showed an old total: the customer is asked to check, not charged silently
    const changed = await call("/api/orders", { method: "POST", body: order([{ id: "pace", col: "Steel", size: 41, q: 1 }], { expectedTotal: 3990 }), ip: "10.80.0.3" });
    expect(changed.status).toBe(400);
    expect(changed.data.field).toBe("price_changed");
    expect(changed.data.error).toContain("NPR 3,490");
  });
});

test.describe("uploads and stored text", () => {
  // Smallest valid PNG (1x1)
  const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));
  async function upload(cookie: string, large: Blob, small: Blob) {
    const form = new FormData();
    form.append("large", large, "a.png");
    form.append("small", small, "b.png");
    const res = await handle(new Request(H + "/api/admin/photos/p-pace", { method: "POST", headers: { origin: H, cookie }, body: form }), "10.9.9.9");
    return { status: res.status, data: await res.json() };
  }

  test("a file is accepted by its real content, not the type it claims", async () => {
    const cookie = await login();
    const fake = new Blob(["<script>alert(1)</script>"], { type: "image/png" });
    const svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'], { type: "image/png" });
    expect((await upload(cookie, fake, fake)).status).toBe(400);
    expect((await upload(cookie, svg, svg)).status).toBe(400);
    const ok = await upload(cookie, new Blob([PNG], { type: "application/octet-stream" }), new Blob([PNG], { type: "image/webp" }));
    expect(ok.status).toBe(201);
    expect(ok.data.url).toMatch(/\.png$/); // stored with the real type's extension
    expect((await call("/api/admin/photos/p-pace", { method: "DELETE", cookie })).status).toBe(200);
  });

  test("product names cannot inject markup into the shop", async ({ page, baseURL, request }) => {
    await adminLogin(request, baseURL!);
    const name = `Probe"><img src=x onerror="window.__xss=1">`;
    const put = await request.put("/api/admin/products/xss-probe", { headers: { origin: baseURL! }, data: { name, style: "Running", type: "runner", price: 2000, colours: ["Ember"], genders: ["Men"], uses: ["Gym"], sizes: [40], isNewProduct: true } });
    expect(put.ok()).toBeTruthy();
    try {
      await page.goto("/product/xss-probe");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
      expect(await page.locator(".stage svg").first().getAttribute("aria-label")).toBe(name);
    } finally {
      await request.delete("/api/admin/products/xss-probe", { headers: { origin: baseURL! } });
    }
  });
});

test.describe("production configuration fails closed", () => {
  const run = (code: string, env: Record<string, string>) => {
    const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(SUPABASE_|REELO_|ADMIN_|NETLIFY|CONTEXT|LOCAL_DATA)/.test(k)));
    return execFileSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], { env: { ...clean, ...env }, encoding: "utf8" }).trim();
  };
  const STORE = `const m = await import("./server/store/index.ts"); try { console.log("USED:" + m.getStore().kind) } catch (e) { console.log("REFUSED:" + e.message) }`;
  const SECRET = `const a = await import("./server/auth.ts"); try { a.sessionCookie(new Request("https://x/")); console.log("SIGNED") } catch (e) { console.log("REFUSED:" + e.message) }`;

  test("without database settings a deployed site refuses to start instead of using sample data", () => {
    expect(run(STORE, {})).toMatch(/^REFUSED:No database configured/);
    expect(run(STORE, { SUPABASE_URL: "https://example.supabase.co" })).toMatch(/^REFUSED:Database misconfigured/);
    expect(run(STORE, { SUPABASE_SERVICE_ROLE_KEY: "not-a-real-key" })).toMatch(/^REFUSED:Database misconfigured/);
    expect(run(STORE, { REELO_LOCAL_STORE: "1" })).toBe("USED:local");
  });

  test("a deployed site needs its own session secret and a 12+ character password", () => {
    expect(run(SECRET, { ADMIN_PASSWORD: "a-long-enough-pass" })).toMatch(/^REFUSED:ADMIN_SESSION_SECRET/);
    expect(run(SECRET, { ADMIN_PASSWORD: "a-long-enough-pass", ADMIN_SESSION_SECRET: "s".repeat(32) })).toBe("SIGNED");
    expect(run(`const a = await import("./server/auth.ts"); console.log(String(a.adminConfigured()))`, { ADMIN_PASSWORD: "eightchr" })).toBe("false");
    expect(run(`const a = await import("./server/auth.ts"); console.log(String(a.sessionCookie(new Request("http://x/"))))`, { ADMIN_PASSWORD: "a-long-enough-pass", ADMIN_SESSION_SECRET: "s".repeat(32) })).toContain("; Secure");
  });

  test("pages and API answers carry security headers", async ({ request }) => {
    const api = await request.get("/api/catalog");
    expect(api.headers()["x-content-type-options"]).toBe("nosniff");
    expect(api.headers()["x-frame-options"]).toBe("DENY");
    // The deployed page function adds the content policy (needs a build for its template)
    test.skip(!existsSync("server/generated/template.js"), "run npm run build first");
    const out = run(`const f = await import("./netlify/functions/pages.ts"); const r = await f.default(new Request("http://x/")); console.log(r.headers.get("content-security-policy") + "|" + r.headers.get("x-frame-options"))`, { REELO_LOCAL_STORE: "1", LOCAL_DATA_DIR: ".data-unit" });
    expect(out).toContain("script-src 'self'");
    expect(out).toContain("frame-ancestors 'none'");
    expect(out).toMatch(/\|DENY$/);
  });
});
