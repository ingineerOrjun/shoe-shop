// Security headers for every response from the site's own code (pages, API, local server).
// Static files on Netlify get the same set from netlify.toml.
const SUPABASE = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";

/** Content-Security-Policy for the built site. Scripts only from the site itself; photos also from Supabase storage. */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // React sets inline style attributes and the shoe drawings carry some
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${SUPABASE ? " " + SUPABASE : ""}`,
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
};
/** Headers for HTML pages: the above plus the content policy */
export const PAGE_HEADERS = { ...SECURITY_HEADERS, "content-security-policy": CSP };
