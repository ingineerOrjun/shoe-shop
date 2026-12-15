import type { Product } from "./types.js";

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const SHOP_PRESETS = ["men", "women", "kids", "sports", "casual", "sneakers", "everyday", "new", "sale"];

export function sitemap(origin: string, products: Product[]): string {
  const urls = ["/", "/shop", ...SHOP_PRESETS.map(p => "/shop/" + p), "/finder", ...products.filter(p => !p.isSample).map(p => "/product/" + p.id)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(origin + u)}</loc></url>`).join("\n")}\n</urlset>\n`;
}

export function robots(origin: string) {
  return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
}
