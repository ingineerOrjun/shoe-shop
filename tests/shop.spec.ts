import { test, expect } from "@playwright/test";
import { watchErrors, addToBag, adminLogin } from "./helpers";

test.describe("filter and sort", () => {
  test("category filter, sale preset and price sorting", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/shop");
    await expect(page.getByRole("heading", { level: 1, name: "All footwear" })).toBeVisible();
    const count = page.locator(".shophead [role=status]");
    await expect(count).toHaveText("12 pairs");

    const filters = page.getByRole("complementary", { name: "Filters" });
    await filters.getByRole("button", { name: "Boots", exact: true }).click();
    await expect(count).toHaveText("2 pairs");
    await expect(page.locator(".grid .card h3")).toHaveText(["Ridge Mid", "Summit Trek"]);

    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(count).toHaveText("12 pairs");

    await page.getByRole("button", { name: /^Sort/ }).click();
    await page.getByRole("option", { name: "Price, low to high" }).click();
    const prices = await page.locator(".grid .card .info .price").evaluateAll(els =>
      els.map(e => Number(e.firstChild!.textContent!.replace(/[^\d]/g, ""))));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));

    await page.goto("/shop/sale");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sale");
    await expect(count).toHaveText("4 pairs");
    expect(errors).toEqual([]);
  });

  test("old hash links redirect to real paths", async ({ page }) => {
    await page.goto("/#shop-kids");
    await expect(page).toHaveURL(/\/shop\/kids$/);
    await page.goto("/#p-volt");
    await expect(page).toHaveURL(/\/product\/volt$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stride Volt");
  });
});

test("add to bag keeps the bag after a reload", async ({ page }) => {
  const errors = watchErrors(page);
  await addToBag(page, "court", "40");
  const bag = page.getByRole("dialog", { name: "Shopping bag" });
  await expect(bag.locator(".line-item")).toContainText("Court 01");
  await expect(bag.locator(".line-item")).toContainText("EU 40");
  await bag.getByRole("button", { name: "One more" }).click();
  await expect(bag.locator(".total")).toContainText("NPR 7,380");
  await page.reload();
  await expect(page.getByRole("button", { name: "Shopping bag, 2 items" })).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe("checkout", () => {
  test("form checks the phone number and delivery address", async ({ page }) => {
    await addToBag(page, "volt", "41");
    const bag = page.getByRole("dialog", { name: "Shopping bag" });
    await bag.getByRole("button", { name: "Proceed to checkout" }).click();
    await bag.getByLabel("Full name").fill("Ram Bahadur");
    await bag.getByLabel("Mobile number").fill("12345");
    await bag.getByRole("button", { name: "Place order" }).click();
    // The browser refuses a phone number that does not match 9XXXXXXXXX
    expect(await bag.getByLabel("Mobile number").evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
    await expect(bag.getByRole("heading", { name: "Checkout" })).toBeVisible();

    await bag.getByLabel("Mobile number").fill("9812345678");
    await bag.getByLabel("How do you want it?").selectOption("delivery");
    await bag.getByRole("button", { name: "Place order" }).click();
    await expect(bag.getByRole("alert")).toHaveText("Add a delivery address.");
  });

  test("server rejects bad orders and ignores prices from the browser", async ({ request, baseURL }) => {
    const headers = { origin: baseURL! };
    const good = { name: "Ram Bahadur", phone: "9812345678", fulfilment: "pickup", items: [{ id: "pace", col: "Steel", size: 40, q: 1, price: 1 }] };
    const bad = async (patch: object, message: RegExp) => {
      const r = await request.post("/api/orders", { data: { ...good, ...patch }, headers });
      expect(r.status()).toBe(400);
      expect((await r.json()).error).toMatch(message);
    };
    await bad({ name: "" }, /full name/);
    await bad({ phone: "8812345678" }, /starting with 9/);
    await bad({ phone: "98123" }, /10-digit/);
    await bad({ fulfilment: "delivery", address: " " }, /delivery address/);
    await bad({ items: [{ id: "pace", col: "Steel", size: 40, q: 10 }] }, /1 to 9/);
    await bad({ items: [{ id: "pace", col: "Steel", size: 40, q: 0 }] }, /1 to 9/);
    await bad({ items: [{ id: "pace", col: "Pink", size: 40, q: 1 }] }, /colour/);
    await bad({ items: [{ id: "pace", col: "Steel", size: 30, q: 1 }] }, /not listed/);
    await bad({ items: [{ id: "campus", col: "Black", size: 40, q: 1 }] }, /not available/);
    await bad({ items: [] }, /empty/);

    const cross = await request.post("/api/orders", { data: good, headers: { origin: "https://example.com" } });
    expect(cross.status()).toBe(403);

    const ok = await request.post("/api/orders", { data: good, headers });
    expect(ok.status()).toBe(201);
    expect((await ok.json()).total).toBe(3490); // sale price from the database, not the 1 sent above
  });
});

test("placing an order saves it for the shop", async ({ page, request, baseURL }) => {
  const errors = watchErrors(page);
  await addToBag(page, "tempo", "38");
  const bag = page.getByRole("dialog", { name: "Shopping bag" });
  await bag.getByRole("button", { name: "Proceed to checkout" }).click();
  await bag.getByLabel("Full name").fill("Sita Sharma");
  await bag.getByLabel("Mobile number").fill("+977 9801234567");
  await bag.getByLabel("How do you want it?").selectOption("delivery");
  await bag.getByLabel("Delivery address (if delivery)").fill("Koteshwor, near the chowk");
  await bag.getByRole("button", { name: "Place order" }).click();
  await expect(bag.getByRole("heading", { name: "Order placed" })).toBeVisible();
  const number = Number((await bag.locator(".pad p").first().textContent())!.match(/number is (\d+)/)![1]);
  await expect(page.getByRole("button", { name: "Shopping bag, 0 items" })).toBeAttached();

  await adminLogin(request, baseURL!);
  const orders = await (await request.get("/api/admin/orders")).json();
  const order = orders.find((o: any) => o.number === number);
  expect(order).toMatchObject({ customerName: "Sita Sharma", phone: "9801234567", fulfilment: "delivery", status: "new", total: 3290 });
  expect(order.items).toEqual([{ productId: "tempo", productName: "Tempo Knit", colour: "Black", size: 38, quantity: 1, unitPrice: 3290 }]);

  const upd = await request.patch(`/api/admin/orders/${order.id}`, { data: { status: "confirmed" }, headers: { origin: baseURL! } });
  expect((await upd.json()).status).toBe("confirmed");
  expect(errors).toEqual([]);
});

test("finder narrows down to matching pairs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/finder");
  await page.getByRole("button", { name: "Running", exact: true }).click();
  await page.getByRole("button", { name: "Gym", exact: true }).click();
  await page.getByRole("button", { name: "NPR 2,000 to 3,999" }).click();
  await expect(page.locator(".qart span")).toHaveText("2 pairs still in the running");
  await page.locator(".opts").getByRole("button", { name: "40", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("2 matches for you");
  await expect(page.locator(".grid .card h3")).toHaveText(["Pace Runner", "Tempo Knit"]);
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("What kind of footwear?");
  expect(errors).toEqual([]);
});

test("owner area needs the password", async ({ page, request }) => {
  expect((await request.get("/api/admin/orders")).status()).toBe(401);
  await page.goto("/admin");
  await page.getByLabel("Password").fill("wrong password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("That password is not right.");
});

test("pages carry their own title, share tags and status", async ({ request }) => {
  const html = await (await request.get("/shop/men", { headers: { accept: "text/html" } })).text();
  expect(html).toContain("<title>Men&#39;s footwear | Reelo Juta Ghar</title>");
  expect(html).toContain('property="og:image"');
  const missing = await request.get("/product/does-not-exist", { headers: { accept: "text/html" } });
  expect(missing.status()).toBe(404);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/shop/kids</loc>");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
});

test("search opens ready to type", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.keyboard.type("runner");
  await expect(page.getByRole("searchbox", { name: "Search shoes" })).toHaveValue("runner");
  await expect(page.getByRole("region", { name: "Search results" }).getByText("1 result")).toBeVisible();
});

test.describe("homepage v2", () => {
  test("hero, categories, collections and store link to real routes", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Find your\s*next move\./i);
    await expect(page.getByRole("link", { name: "Explore collection" }).first()).toHaveAttribute("href", "/shop");
    await expect(page.getByRole("link", { name: "Find your style" })).toHaveAttribute("href", "/finder");
    // Illustrations are labelled while no real photograph is uploaded
    await expect(page.locator("#home").getByText("Sample visual · photography to be added")).toBeVisible();

    // Five categories, each leading to an existing shop page
    for (const [name, path] of [["Men", "/shop/men"], ["Women", "/shop/women"], ["Sports", "/shop/sports"], ["Casual", "/shop/casual"], ["Kids", "/shop/kids"]])
      await expect(page.getByRole("link", { name: "Shop " + name, exact: true })).toHaveAttribute("href", path);

    // Collection tabs swap the products and the "view all" link; samples are marked as samples
    const latest = page.locator("#latest");
    await expect(latest.getByText(/Sample products shown for design preview/)).toBeVisible();
    await expect(latest.locator(".card")).toHaveCount(4);
    await latest.getByRole("tab", { name: "Sport & performance" }).click();
    await expect(latest.getByRole("link", { name: /View all sport/i })).toHaveAttribute("href", "/shop/sports");
    await latest.locator(".card h3 a").first().click();
    await expect(page).toHaveURL(/\/product\//);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Store details keep the placeholders and the real directions link
    await page.goto("/#visit");
    const visit = page.locator("#visit");
    await expect(visit.getByText("Sahyoginagar Marga, Koteshwor, Kathmandu, Nepal")).toBeVisible();
    await expect(visit.locator("dd.ph")).toHaveText(["[To be added]", "[To be added]", "[To be added]"]);
    await expect(visit.getByRole("link", { name: "Get directions" })).toHaveAttribute("href", /google\.com\/maps/);
    expect(errors).toEqual([]);
  });

  test("wishlist and bag still work from the homepage cards", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    const card = page.locator("#latest .card").first();
    await card.getByRole("button", { name: /^Save / }).click();
    await expect(page.getByRole("link", { name: "Saved, 1 items" })).toBeVisible();
    await card.getByRole("button", { name: "Add to bag" }).click();
    await card.getByRole("group").getByRole("button").filter({ hasNotText: /sold out/ }).first().click();
    await expect(page.getByRole("dialog", { name: "Shopping bag" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Shopping bag, 1 items" })).toBeAttached();
    expect(errors).toEqual([]);
  });

  test("header navigation is keyboard reachable with a visible focus ring", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab"); // skip link
    await page.keyboard.press("Tab"); // announcement "Visit us"
    await page.keyboard.press("Tab"); // logo
    await page.keyboard.press("Tab"); // first nav item
    const focused = page.locator(":focus");
    await expect(focused).toHaveText("Men");
    const outline = await focused.evaluate(el => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
  });
});
