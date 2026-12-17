// Netlify Function serving every page's HTML with its title, share tags, structured data and catalogue.
// Static files (assets, images) are served first; /api has its own function.
import type { Config } from "@netlify/functions";
import { TEMPLATE } from "../../server/generated/template.js";
import { renderPage } from "../../server/pages.js";
import { PAGE_HEADERS } from "../../server/headers.js";

export default async (req: Request) => {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  try {
    const { status, html, index } = await renderPage(TEMPLATE, req.url);
    return new Response(html, {
      status,
      headers: {
        ...PAGE_HEADERS,
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=0, must-revalidate",
        "netlify-cdn-cache-control": "public, durable, s-maxage=60, stale-while-revalidate=600",
        "netlify-cache-tag": "catalog",
        ...(index ? {} : { "x-robots-tag": "noindex" }),
      },
    });
  } catch (e) {
    console.error("[pages]", e);
    // Fall back to the plain page: the browser then loads the catalogue from /api/catalog itself.
    // 503 tells search engines this is a temporary fault, so they do not index an empty page.
    return new Response(TEMPLATE, { status: 503, headers: { "retry-after": "300", "x-robots-tag": "noindex", ...PAGE_HEADERS, "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
};

export const config: Config = {
  path: "/*",
  excludedPath: ["/api/*", "/sitemap.xml", "/robots.txt", "/assets/*"],
  preferStatic: true,
};
