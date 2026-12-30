import { test, expect } from "@playwright/test";
import { adminLogin, watchErrors } from "./helpers";

const PAGES = ["/", "/shop", "/shop/men", "/product/volt", "/finder", "/admin"];
const WIDTHS = [375, 390, 430, 768, 1440];

// One test per width, so each has its own time limit
for (const width of WIDTHS)
  test(`no horizontal scrolling at ${width}px`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });

test("mobile filter drawer and sticky add to bag", async ({ page }) => {
  await page.goto("/shop");
  await page.getByRole("button", { name: /^Filters/ }).click();
  const drawer = page.getByRole("dialog", { name: "Filters" });
  await drawer.getByRole("button", { name: "Kids", exact: true }).click();
  await drawer.getByRole("button", { name: /Show \d+ pairs/ }).click();
  await expect(page.locator(".shophead [role=status]")).toHaveText("2 pairs");

  await page.goto("/product/volt");
  const sticky = page.locator(".sticky");
  await expect(sticky).toBeVisible();
  await sticky.getByRole("button", { name: "Select size" }).click();
  await expect(page.locator(".warn")).toHaveText("Choose a size first.");
});

test("owner area works on a phone: orders, products and the stock grid fit the screen", async ({ page, baseURL }) => {
  const errors = watchErrors(page);
  await adminLogin(page.request, baseURL!);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const width of [375, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
    expect(await overflow(), `orders at ${width}px`).toBeLessThanOrEqual(0);
    await page.getByRole("tab", { name: "Products" }).click();
    expect(await overflow(), `products at ${width}px`).toBeLessThanOrEqual(0);
    // Widest stock grid in the sample data: 3 colours x 9 sizes. It scrolls inside its own box.
    await page.getByRole("row").filter({ hasText: "Court 01" }).getByRole("button", { name: "Edit" }).click();
    const cell = page.getByLabel("Rose, EU 44, pairs");
    await expect(cell).toBeVisible();
    expect(await overflow(), `stock grid at ${width}px`).toBeLessThanOrEqual(0);
    await cell.scrollIntoViewIfNeeded();
    await cell.fill("2");
    await expect(page.getByRole("button", { name: "Save stock (1 changed)" })).toBeEnabled();
  }
  expect(errors).toEqual([]);
});

test("homepage on a phone: hero actions above the fold and the grouped menu", async ({ page }) => {
  const errors = watchErrors(page);
  for (const [width, height] of [[375, 812], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const cta = page.getByRole("link", { name: "Find your style" });
    const box = (await cta.boundingBox())!;
    expect(box.y + box.height, `hero buttons visible at ${width}px`).toBeLessThanOrEqual(height);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("heading", { name: "Shop" })).toBeVisible();
  await menu.getByRole("link", { name: "Visit the store" }).click();
  await expect(page).toHaveURL(/#visit$/);
  await expect(page.getByRole("heading", { name: "Come find your perfect fit." })).toBeInViewport();
  expect(errors).toEqual([]);
});

test("phone: search fits the header, sort is a bottom sheet, pointer effects stay off", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const field = page.locator(".hs-field");
  await expect(page.getByRole("searchbox", { name: "Search shoes" })).toBeFocused();
  const vw = page.viewportSize()!.width;
  await expect.poll(async () => (await field.boundingBox())!.width).toBeGreaterThan(vw * .7);
  const fb = (await field.boundingBox())!;
  expect(fb.x).toBeGreaterThanOrEqual(0);
  expect(fb.x + fb.width).toBeLessThanOrEqual(vw);
  await expect(page.getByRole("button", { name: /Shopping bag/ })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Close search" }).click();

  // no magnetic or tilt on touch
  const magnet = page.locator(".hm-ctas .magnet").first();
  await expect(magnet).toBeVisible();
  await magnet.dispatchEvent("pointermove", { clientX: 40, clientY: 40, pointerType: "touch" });
  await page.waitForTimeout(100);
  expect(await magnet.evaluate(e => e.style.getPropertyValue("--mx"))).toBe("");

  await page.goto("/shop");
  await page.getByRole("button", { name: /^Sort/ }).tap();
  const sheet = page.getByRole("listbox", { name: "Sort" });
  await expect(sheet).toHaveClass(/sheet/);
  // Measure once the sheet has finished sliding up
  await sheet.evaluate(e => Promise.all((e.closest(".stage") ?? e).getAnimations({ subtree: true }).filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0))));
  const sb = (await sheet.boundingBox())!;
  expect(Math.round(sb.y + sb.height)).toBe(page.viewportSize()!.height);
  await sheet.getByRole("option", { name: "Newest" }).tap();
  await expect(sheet).toHaveCount(0);
  expect(await page.locator(".grid .card .shot").first().evaluate(e => e.style.getPropertyValue("--ry"))).toBe("");
  expect(errors).toEqual([]);
});
