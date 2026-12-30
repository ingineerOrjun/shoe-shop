import { test, expect, type Page } from "@playwright/test";

/** Serve the page as if the shop had no products yet */
async function emptyCatalogue(page: Page, baseURL: string) {
  await page.route(u => u.origin === new URL(baseURL).origin && !/\.\w+$/.test(u.pathname) && !u.pathname.startsWith("/api"), async route => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/(<script[^>]*id="catalog-data"[^>]*>)[\s\S]*?(<\/script>)/, '$1{"products":[],"photos":{}}$2');
    await route.fulfill({ response: res, body });
  });
  await page.route("**/api/catalog", route => route.fulfill({ json: { products: [], photos: {} } }));
}

test.describe("inner pages", () => {
  test("every page has one main heading on its title stage", async ({ page }) => {
    for (const [path, title] of [["/shop", "All footwear"], ["/shop/women", "Women's footwear"], ["/shop/saved", "Saved pairs"], ["/finder", "Find your perfect pair"], ["/no-such-page", "Page not found"]]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
  });
  test("the collection strip marks the current page and moves between collections", async ({ page }) => {
    await page.goto("/shop/men");
    const strip = page.getByRole("navigation", { name: "Collections" });
    await expect(strip.locator("[aria-current=page]")).toHaveText("Men");
    await strip.getByRole("link", { name: "Kids" }).click();
    await expect(page).toHaveURL(/\/shop\/kids$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Kids");
  });
  test("filter chips remove one filter at a time", async ({ page }) => {
    await page.goto("/shop");
    const total = await page.locator(".grid .card").count();
    const side = page.getByRole("complementary", { name: "Filters" });
    await side.getByRole("button", { name: "Boots", exact: true }).click();
    const boots = await page.locator(".grid .card").count();
    expect(boots).toBeLessThan(total);
    await side.getByRole("button", { name: "Kids", exact: true }).click();
    await expect(page.getByRole("heading", { name: "No pairs match these filters" })).toBeInViewport();
    await page.getByRole("button", { name: "Remove filter Kids" }).click();
    await expect(page.locator(".grid .card")).toHaveCount(boots);
    await page.getByRole("button", { name: "Remove filter Boots" }).click();
    await expect(page.locator(".grid .card")).toHaveCount(total);
  });
  test("an empty saved list explains itself; a saved pair replaces it", async ({ page }) => {
    await page.goto("/shop/saved");
    await expect(page.getByRole("heading", { name: "No saved pairs yet." })).toBeVisible();
    await page.getByRole("button", { name: /^Save / }).first().click();
    await expect(page.getByRole("heading", { name: "No saved pairs yet." })).toHaveCount(0);
    await expect(page.locator(".grid .card")).toHaveCount(1);
  });
  test("with no products, shop and finder say so without blaming filters", async ({ page, baseURL }) => {
    await emptyCatalogue(page, baseURL!);
    for (const path of ["/shop", "/shop/men", "/finder"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "New stock is on its way." })).toBeVisible();
      await expect(page.getByText("No pairs match these filters")).toHaveCount(0);
      await expect(page.getByRole("link", { name: /^Get directions/ }).first()).toBeVisible();
    }
  });
  test("the product page keeps unknown facts as placeholders and checkout lists the order", async ({ page }) => {
    await page.goto("/product/volt");
    await expect(page.locator(".specs")).toContainText("Materials and care[To be added]");
    await expect(page.locator(".ful")).toContainText("Exchange policy: [To be added]");
    await page.locator(".sizes button:enabled").first().click();
    await page.locator(".buyrow .btn").click();
    const bag = page.getByRole("dialog", { name: "Shopping bag" });
    await expect(bag.locator("[aria-current=step]")).toHaveText("Bag");
    await bag.getByRole("button", { name: "Proceed to checkout" }).click();
    await expect(bag.locator("[aria-current=step]")).toHaveText("Details");
    await expect(bag.getByRole("list", { name: "In this order" }).getByRole("listitem")).toHaveCount(1);
  });
});
