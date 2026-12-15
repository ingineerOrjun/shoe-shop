// Owner sign-in for /admin: one password (ADMIN_PASSWORD) and a signed, HttpOnly session cookie.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "reelo_admin";
const HOURS = 12;

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NETLIFY) throw new Error("ADMIN_SESSION_SECRET must be set (32+ random characters).");
  // Local development only: derive one from the password so sign-in works without extra setup
  return "dev-only:" + (process.env.ADMIN_PASSWORD ?? "");
}
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");
const sameText = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export const adminConfigured = () => (process.env.ADMIN_PASSWORD ?? "").length >= 8;
export const passwordMatches = (given: unknown) => adminConfigured() && typeof given === "string" && sameText(given, process.env.ADMIN_PASSWORD!);

function cookieAttrs(req: Request, maxAge: number) {
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return `Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}
export function sessionCookie(req: Request): string {
  const exp = String(Date.now() + HOURS * 3600_000);
  return `${COOKIE}=${exp}.${sign(exp)}; ${cookieAttrs(req, HOURS * 3600)}`;
}
export const clearCookie = (req: Request) => `${COOKIE}=; ${cookieAttrs(req, 0)}`;

export function isAdmin(req: Request): boolean {
  if (!adminConfigured()) return false;
  const raw = (req.headers.get("cookie") ?? "").split(/;\s*/).find(c => c.startsWith(COOKIE + "="));
  const [exp, mac] = (raw?.slice(COOKIE.length + 1) ?? "").split(".");
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  try { return sameText(mac, sign(exp)); } catch { return false; }
}

/** Blocks cross-site form posts: changes must come from this site's own pages */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  return origin === new URL(req.url).origin;
}

// Slows down password guessing. Best effort: each server instance keeps its own count.
const tries = new Map<string, { n: number; until: number }>();
export function loginBlocked(ip: string): number {
  const t = tries.get(ip);
  return t && t.n >= 5 && t.until > Date.now() ? Math.ceil((t.until - Date.now()) / 1000) : 0;
}
export function loginFailed(ip: string) {
  const t = tries.get(ip);
  const n = t && t.until > Date.now() ? t.n + 1 : 1;
  tries.set(ip, { n, until: Date.now() + 15 * 60_000 });
}
export const loginSucceeded = (ip: string) => tries.delete(ip);
