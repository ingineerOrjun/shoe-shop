// Premium experience: each of the ten interactions, checked for real behaviour (not just looks).
// Runs against the throwaway local test store (.data-test); no real data or services.
import { test, expect } from "@playwright/test";
import { watchErrors, adminLogin } from "./helpers";

test.describe("01 search expand", () => {
  test("opens focused, filters, Enter opens the first result, Escape closes and returns focus", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    const open = page.getByRole("button", { name: "Search", exact: true });
    await open.click();
    const box = page.getByRole("searchbox", { name: "Search shoes" });
    await expect(box).toBeFocused();
    await expect.poll(() => page.locator(".hs-field").evaluate(e => e.getBoundingClientRect().width)).toBeGreaterThan(300);
    await box.fill("tempo");
    await expect(page.getByRole("region", { name: "Search results" }).getByText("1 result")).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(box).toHaveValue("");
    await expect(box).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("region", { name: "Search results" })).toHaveCount(0);
    await expect(open).toBeFocused();
    await open.click();
    await box.fill("tempo");
    await box.press("Enter");
    await expect(page).toHaveURL(/\/product\/tempo$/);
    await expect(page.getByRole("region", { name: "Search results" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe("02 skeleton handoff", () => {
  test("owner lists show a skeleton only while loading, and an error replaces it", async ({ page, baseURL }) => {
    await adminLogin(page.request, baseURL!);
    await page.route("**/api/admin/orders", async route => { await new Promise(r => setTimeout(r, 900)); await route.continue(); });
    await page.goto("/admin");
    await expect(page.getByRole("status", { name: "Loading orders" })).toBeVisible();
    await expect(page.getByRole("status", { name: "Loading orders" })).toHaveCount(0, { timeout: 5000 });
    await page.unroute("**/api/admin/orders");
    await page.route("**/api/admin/products", route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Test failure" }) }));
    await page.getByRole("tab", { name: "Products" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Test failure" })).toBeVisible();
    await expect(page.getByRole("status", { name: "Loading products" })).toHaveCount(0);
  });
});

test.describe("03 tab pill glide", () => {
  test("real tabs: click and arrow keys change the products, the pill follows", async ({ page }) => {
    await page.goto("/#latest");
    const tabs = page.getByRole("tablist", { name: "Choose a collection" });
    const first = tabs.getByRole("tab", { name: "New arrivals" });
    await expect(first).toHaveAttribute("aria-selected", "true");
    const panel = page.getByRole("tabpanel");
    const before = await panel.locator(".card h3").allTextContents();
    const pillX = () => page.locator(".tabs-pill").evaluate(e => e.getBoundingClientRect().left);
    const x0 = await pillX();
    await first.focus();
    await page.keyboard.press("ArrowRight");
    const second = tabs.getByRole("tab", { name: "Everyday essentials" });
    await expect(second).toHaveAttribute("aria-selected", "true");
    await expect(second).toBeFocused();
    await expect.poll(pillX).toBeGreaterThan(x0 + 20);
    await page.keyboard.press("End");
    await expect(tabs.getByRole("tab", { name: "Sport & performance" })).toHaveAttribute("aria-selected", "true");
    expect(await panel.locator(".card h3").allTextContents()).not.toEqual(before);
    await expect(page.getByRole("link", { name: /View all sport/i })).toHaveAttribute("href", "/shop/sports");
  });
});

test.describe("04 toggle squash", () => {
  test("the On sale switch changes its value and the results", async ({ page }) => {
    await page.goto("/shop");
    const sw = page.locator("aside").getByRole("switch", { name: "On sale" });
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await sw.click();
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await expect(page.locator(".shophead [role=status]")).not.toHaveText("12 pairs");
    await sw.press("Space");
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await expect(page.locator(".shophead [role=status]")).toHaveText("12 pairs");
  });
});

test.describe("05 origin-aware menu", () => {
  test("sort menu opens from its trigger, works by keyboard and closes on Escape and outside click", async ({ page }) => {
    await page.goto("/shop");
    const trigger = page.getByRole("button", { name: /^Sort/ });
    await trigger.click();
    const list = page.getByRole("listbox", { name: "Sort" });
    await expect(list).toBeVisible();
    const t = (await trigger.boundingBox())!, l = (await list.boundingBox())!;
    expect(l.y).toBeGreaterThanOrEqual(t.y + t.height);
    expect(l.x + l.width).toBeLessThanOrEqual(1440);
    expect(await list.evaluate(e => getComputedStyle(e).transformOrigin)).toMatch(/px 0px/);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(list).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(trigger).toContainText("Price, low to high");
    await trigger.click();
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);
    await trigger.click();
    await page.locator("h1").click();
    await expect(list).toHaveCount(0);
  });
});

test.describe("06 magnetic button", () => {
  test("the hero call to action drifts toward a fine pointer and settles back", async ({ page }) => {
    await page.goto("/");
    const magnet = page.locator(".hm-ctas .magnet").first();
    const b = (await magnet.boundingBox())!;
    await page.mouse.move(b.x + b.width - 6, b.y + 8, { steps: 4 });
    await expect.poll(() => magnet.evaluate(e => e.style.getPropertyValue("--mx"))).not.toBe("0px");
    await page.mouse.move(5, 5);
    await expect.poll(() => magnet.evaluate(e => e.style.getPropertyValue("--mx"))).toBe("0px");
    await expect(magnet.getByRole("link", { name: "Explore collection" })).toHaveAttribute("href", "/shop");
  });
});

test.describe("07 button to progress", () => {
  test("Place order shows real progress, blocks repeats, and keeps the form after an error", async ({ page }) => {
    await page.goto("/product/pace");
    await page.locator(".sizes").getByRole("button", { name: "41", exact: true }).click();
    await page.locator(".buyrow").getByRole("button", { name: "Add to bag" }).click();
    const bag = page.getByRole("dialog", { name: "Shopping bag" });
    await bag.getByRole("button", { name: "Proceed to checkout" }).click();
    await bag.getByLabel("Full name").fill("Progress Test");
    await bag.getByLabel("Mobile number").fill("9800000077");
    // A refused order: no success, error shown, details kept
    await page.route("**/api/orders", route => route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "Test: the shop refused this order." }) }));
    await bag.getByRole("button", { name: "Place order" }).click();
    await expect(bag.getByRole("alert").filter({ hasText: "Test: the shop refused this order." })).toBeVisible();
    await expect(bag.getByLabel("Full name")).toHaveValue("Progress Test");
    await expect(bag.getByRole("heading", { name: "Order placed" })).toHaveCount(0);
    // A slow order: the button is busy and disabled until the server answers
    await page.unroute("**/api/orders");
    await page.route("**/api/orders", async route => { await new Promise(r => setTimeout(r, 900)); await route.continue(); });
    await bag.getByRole("button", { name: "Place order" }).click();
    const busy = bag.locator("button[aria-busy=true]");
    await expect(busy).toBeDisabled();
    await expect(busy).toContainText("Placing order");
    await expect(bag.getByRole("heading", { name: "Order placed" })).toBeVisible();
  });

  test("Add to bag confirms only after the pair is in the bag", async ({ page }) => {
    await page.goto("/product/volt");
    const btn = page.locator(".buyrow .btn");
    await btn.click();
    await expect(page.locator(".warn")).toHaveText("Choose a size first.");
    await expect(btn).not.toContainText("Added");
    await page.locator(".sizes").getByRole("button", { name: "40", exact: true }).click();
    await btn.click();
    await expect(page.getByRole("button", { name: "Shopping bag, 1 items" })).toBeAttached();
    await expect(btn).toContainText("Added to bag");
    await expect(btn).toContainText("Add to bag", { timeout: 4000 });
  });
});

test.describe("08 velocity tilt", () => {
  test("a card image tilts a few degrees under a fine pointer and returns flat", async ({ page }) => {
    await page.goto("/shop");
    const shot = page.locator(".grid .card .shot").first();
    const b = (await shot.boundingBox())!;
    await page.mouse.move(b.x + b.width * .2, b.y + b.height * .5);
    await page.mouse.move(b.x + b.width * .85, b.y + b.height * .3, { steps: 6 });
    const deg = () => shot.evaluate(e => { const m = new DOMMatrix(getComputedStyle(e).transform); return Math.asin(Math.min(1, Math.abs(m.m13))) * 180 / Math.PI; });
    await expect.poll(deg).toBeGreaterThan(.5);
    expect(await deg()).toBeLessThanOrEqual(3.2);
    await page.mouse.move(5, 5);
    await expect.poll(deg, { timeout: 3000 }).toBeLessThan(.05);
    // nested controls still work while tilted
    await page.mouse.move(b.x + b.width * .7, b.y + b.height * .4);
    await shot.getByRole("button", { name: /^Save / }).click();
    await expect(shot.getByRole("button", { name: /^Save / })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("09 hold to confirm", () => {
  const ids = ["hold-probe-a", "hold-probe-b"];
  test.afterAll(async ({ request, baseURL }) => {
    await adminLogin(request, baseURL!);
    for (const id of ids) await request.delete("/api/admin/products/" + id, { headers: { origin: baseURL! } });
  });
  test("deleting a product needs a full hold or the keyboard confirm; a short press does nothing", async ({ page, baseURL }) => {
    await adminLogin(page.request, baseURL!);
    for (const id of ids) {
      const put = await page.request.put("/api/admin/products/" + id, { headers: { origin: baseURL! }, data: { name: "Hold Probe " + id.slice(-1).toUpperCase(), style: "Running", type: "runner", price: 2000, colours: ["Ember"], genders: ["Men"], uses: ["Gym"], sizes: [40], isNewProduct: true } });
      expect(put.ok()).toBeTruthy();
    }
    await page.goto("/admin");
    await page.getByRole("tab", { name: "Products" }).click();
    const rowA = page.getByRole("row").filter({ hasText: "Hold Probe A" });
    const del = rowA.getByRole("button", { name: /^Delete\. Press and hold/ });
    // short press: cancelled
    await del.scrollIntoViewIfNeeded();
    const b = (await del.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down(); await page.waitForTimeout(300); await page.mouse.up();
    await page.waitForTimeout(1800);
    await expect(rowA).toHaveCount(1);
    // full hold: deleted
    await page.mouse.down(); await expect(del).toContainText("Keep holding"); await page.waitForTimeout(1700); await page.mouse.up();
    await expect(rowA).toHaveCount(0, { timeout: 5000 });
    // keyboard: Enter asks with a confirm dialog; dismissing keeps the product, accepting deletes it
    const rowB = page.getByRole("row").filter({ hasText: "Hold Probe B" });
    const delB = rowB.getByRole("button", { name: /^Delete\. Press and hold/ });
    page.once("dialog", d => d.dismiss());
    await delB.focus(); await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    await expect(rowB).toHaveCount(1);
    page.once("dialog", d => { expect(d.message()).toContain("Hold Probe B"); d.accept(); });
    await delB.focus(); await page.keyboard.press("Enter");
    await expect(rowB).toHaveCount(0, { timeout: 5000 });
  });
});

test.describe("10 liquid heart", () => {
  test("the heart reflects saved state, survives a reload and empties when removed", async ({ page }) => {
    await page.goto("/product/metro");
    const heart = page.locator(".buyrow").getByRole("button", { name: "Save Metro Low" });
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    await heart.press("Enter");
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await expect(heart.locator("svg.lheart")).toHaveClass(/\bon\b/);
    await page.reload();
    await expect(page.locator(".buyrow").getByRole("button", { name: "Save Metro Low" })).toHaveAttribute("aria-pressed", "true");
    await page.locator(".buyrow").getByRole("button", { name: "Save Metro Low" }).click();
    await expect(page.locator(".buyrow svg.lheart")).not.toHaveClass(/\bon\b/);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("reelo-wish") || "[]"))).not.toContain("metro");
  });
});

test("owner availability uses a real switch", async ({ page, baseURL }) => {
  await adminLogin(page.request, baseURL!);
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Products" }).click();
  await expect(page.getByRole("switch", { name: "Available" }).first()).toBeVisible();
});

test.describe("02 photo handoff", () => {
  const slot = "p-breeze";
  test.afterAll(async ({ request, baseURL }) => {
    await adminLogin(request, baseURL!);
    await request.delete("/api/admin/photos/" + slot, { headers: { origin: baseURL! } });
  });
  test("an uploaded photo shimmers while it downloads, then shows; a failed one falls back to the drawing", async ({ page, baseURL }) => {
    await adminLogin(page.request, baseURL!);
    const png = { name: "a.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") };
    const up = await page.request.post("/api/admin/photos/" + slot, { headers: { origin: baseURL! }, multipart: { large: png, small: png } });
    expect(up.status()).toBe(201);
    const urls = await up.json();
    const isPhoto = (u: URL) => [urls.url, urls.thumb].some(x => x && u.href.endsWith(new URL(x, baseURL).pathname));
    let release = () => {};
    const gate = new Promise<void>(r => { release = r; });
    await page.route(isPhoto, async route => { await gate; await route.continue(); });
    await page.goto("/product/breeze", { waitUntil: "domcontentloaded" });
    const media = page.locator(".stage .media");
    await expect(media).toHaveClass(/is-loading/);
    // Measure at rest, not while the view is still easing in
    await media.evaluate(e => Promise.all((e.closest(".stage") ?? e).getAnimations({ subtree: true }).filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0))));
    const before = await media.boundingBox();
    release();
    await expect(media).toHaveClass(/is-loaded/);
    await expect(media).not.toHaveClass(/is-loading/);
    await expect(media.locator("img")).toHaveCSS("opacity", "1");
    expect(await media.boundingBox()).toEqual(before); // no layout shift
    // A cached photo must not stay hidden
    await page.reload();
    await expect(media.locator("img")).toHaveCSS("opacity", "1");
    // A photo that cannot be fetched leaves no skeleton behind
    const fresh = await page.context().browser()!.newContext({ baseURL });
    const p2 = await fresh.newPage();
    await p2.route(isPhoto, route => route.abort());
    await p2.goto("/product/breeze");
    await expect(p2.locator(".stage .media svg").first()).toBeVisible();
    await expect(p2.locator(".stage .media")).not.toHaveClass(/is-loading/);
    await fresh.close();
  });
});
