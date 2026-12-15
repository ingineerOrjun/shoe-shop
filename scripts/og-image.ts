// Draws public/og-image.png (1200x630), the picture shown when a link to the site is shared.
// Uses only the brand colours, fonts, logo and the drawn shoe. Run: npx tsx scripts/og-image.ts
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { shoe } from "../src/art.js";

const font = (pkg: string, w: number) => readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`).toString("base64");
const html = `<!doctype html><html><head><style>
@font-face{font-family:SG;font-weight:700;src:url(data:font/woff2;base64,${font("space-grotesk", 700)})}
@font-face{font-family:IN;font-weight:600;src:url(data:font/woff2;base64,${font("inter", 600)})}
body{margin:0;width:1200px;height:630px;background:#111827;color:#f5f3ee;font-family:IN;overflow:hidden;position:relative}
.ghost{position:absolute;right:-30px;top:40px;font:700 300px/1 SG;color:transparent;-webkit-text-stroke:2px #3a4257;letter-spacing:-.04em}
.slab{position:absolute;right:0;bottom:0;width:640px;height:230px;background:#e84b2c;clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)}
.shoe{position:absolute;right:-20px;top:180px;width:570px;transform:rotate(-8deg);filter:drop-shadow(0 30px 30px rgba(0,0,0,.45))}
.logo{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:16px;font:700 44px/1 SG;letter-spacing:-.02em}
.logo small{display:block;font:600 13px/1.8 IN;letter-spacing:.34em}
.text{position:absolute;left:72px;bottom:80px}
.tag{font:600 18px IN;letter-spacing:.2em;text-transform:uppercase;color:#e84b2c;margin:0 0 14px}
h1{margin:0;font:700 96px/.92 SG;letter-spacing:-.04em;text-transform:uppercase}h1 em{font-style:normal;color:#e84b2c}
.where{margin:22px 0 0;font:600 22px IN;color:#8b929c}
</style></head><body>
<span class="ghost">MOVE</span><span class="slab"></span><div class="shoe">${shoe("runner", "Ember", "Reelo runner")}</div>
<div class="logo"><svg width="60" height="60" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="#e84b2c"/><path d="M13 32V11h9c9 0 9 12 0 12h-9M21 23c3 5 6 9 12 8" fill="none" stroke="#f5f3ee" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>REELO<small>JUTA GHAR</small></span></div>
<div class="text"><p class="tag">Step into your style</p><h1>Find your<br>next <em>move.</em></h1><p class="where">Footwear shop · Koteshwor, Kathmandu</p></div>
</body></html>`;

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || "chromium" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "public/og-image.png" });
await browser.close();
console.log("Wrote public/og-image.png");
