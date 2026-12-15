import { test, expect } from "@playwright/test";
import { watchErrors } from "./helpers";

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
