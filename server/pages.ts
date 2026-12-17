// Fills the page template with the title, description, share tags, structured data and the catalogue,
// so crawlers and link previews see real content and the browser needs no extra request.
import { pageMeta, jsonLd, SITE_NAME } from "../src/seo.js";
import { noindexSite } from "./seo.js";
import { catalog } from "./api.js";

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** JSON that is safe inside a <script> element */
const scriptJson = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export async function renderPage(template: string, reqUrl: string): Promise<{ status: number; html: string; index: boolean }> {
  const url = new URL(reqUrl);
  const origin = (process.env.SITE_URL || url.origin).replace(/\/$/, "");
  const data = await catalog();
  const meta = pageMeta(url.pathname, data.products, data.photos);
  if (noindexSite()) meta.index = false;
  const abs = (u: string) => (u.startsWith("http") ? u : origin + u);
  const canonical = origin + (url.pathname.replace(/\/+$/, "") || "/");
  const ld = jsonLd(meta, origin, url.pathname.replace(/\/+$/, "") || "/");
  const head = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    meta.index ? `<link rel="canonical" href="${esc(canonical)}">` : `<meta name="robots" content="noindex">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:type" content="${meta.product ? "product" : "website"}">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    `<meta property="og:description" content="${esc(meta.description)}">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    `<meta property="og:image" content="${esc(abs(meta.image))}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ld ? `<script type="application/ld+json">${scriptJson(ld)}</script>` : "",
  ].filter(Boolean).join("\n");
  const html = template
    .replace(/<title>[^<]*<\/title>/, "")
    .replace(/<meta name="description"[^>]*>/, "")
    .replace("</head>", `${head}\n</head>`)
    .replace('<div id="root"></div>', `<div id="root"></div>\n<script id="catalog-data" type="application/json">${scriptJson(data)}</script>`);
  return { status: meta.status, html, index: meta.index };
}

