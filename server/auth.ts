// Owner sign-in for /admin: one password (ADMIN_PASSWORD) and a signed, HttpOnly session cookie.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { localMode } from "./runtime.js";

const COOKIE = "reelo_admin";
const HOURS = 12;
/** Failed sign-ins allowed per connection in LOGIN_WINDOW before it is blocked */
export const LOGIN_LIMIT = 5;
export const LOGIN_WINDOW_MS = 15 * 60_000;

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (!localMode()) throw new Error("ADMIN_SESSION_SECRET must be set to 32 or more random characters.");
  return "local-development-only:" + (process.env.ADMIN_PASSWORD ?? "");
}
const hmac = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");
const sameText = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
/** Changes whenever the password changes, so a new password ends every existing session */
const passwordStamp = () => createHash("sha256").update("pw:" + (process.env.ADMIN_PASSWORD ?? "")).digest("base64url").slice(0, 16);

/** 12+ characters on a live site; 8 is accepted in local development */
export const MIN_PASSWORD = () => (localMode() ? 8 : 12);
export const adminConfigured = () => (process.env.ADMIN_PASSWORD ?? "").length >= MIN_PASSWORD();
export const passwordMatches = (given: unknown) => adminConfigured() && typeof given === "string" && given.length <= 200 && sameText(given, process.env.ADMIN_PASSWORD!);

function cookieAttrs(req: Request, maxAge: number) {
  // Always Secure on a live site; plain http is allowed only for local development
  const secure = !localMode() || new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return `Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}
const sessionMac = (exp: string) => hmac(`session.${exp}.${passwordStamp()}`);
export function sessionCookie(req: Request): string {
  const exp = String(Date.now() + HOURS * 3600_000);
  return `${COOKIE}=${exp}.${sessionMac(exp)}; ${cookieAttrs(req, HOURS * 3600)}`;
}
export const clearCookie = (req: Request) => `${COOKIE}=; ${cookieAttrs(req, 0)}`;

export function isAdmin(req: Request): boolean {
  if (!adminConfigured()) return false;
  const raw = (req.headers.get("cookie") ?? "").split(/;\s*/).find(c => c.startsWith(COOKIE + "="));
  const [exp, mac, extra] = (raw?.slice(COOKIE.length + 1) ?? "").split(".");
  if (!exp || !mac || extra !== undefined || !/^\d{13}$/.test(exp)) return false;
  const expires = Number(exp);
  if (expires < Date.now() || expires > Date.now() + HOURS * 3600_000 + 60_000) return false;
  try { return sameText(mac, sessionMac(exp)); } catch { return false; }
}

/** Blocks cross-site posts: changes must come from this site's own pages */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  const allowed = [new URL(req.url).origin];
  if (process.env.SITE_URL) allowed.push(new URL(process.env.SITE_URL).origin);
  return allowed.includes(origin);
}

/** Keyed hash of the client's IP address, so limits work without storing the address itself */
export const clientHash = (ip: string) => hmac("client." + ip).slice(0, 24);
