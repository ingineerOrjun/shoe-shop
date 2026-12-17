import { test, expect } from "@playwright/test";
import { adminLogin, watchErrors } from "./helpers";

const PAGES = ["/", "/shop", "/shop/men", "/product/volt", "/finder", "/admin"];
const WIDTHS = [375, 390, 430, 768, 1440];

test("no horizontal scrolling at any supported width", async ({ page }) => {
  const errors = watchErrors(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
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
