// Stock per colour and size, against the running test server (throwaway .data-test database, sample products only).
import { test, expect, type APIRequestContext } from "@playwright/test";
import { adminLogin, watchErrors } from "./helpers";

let phone = 9840000000;
const nextPhone = () => String(phone++);
const order = (items: object[], extra: object = {}) => ({ name: "Stock Test", phone: nextPhone(), fulfilment: "pickup", paymentMethod: "cash", items, ...extra });

async function stockOf(request: APIRequestContext, id: string, colour: string, size: number) {
  const list = await (await request.get("/api/admin/products")).json();
  return list.find((p: any) => p.id === id).stock.find((r: any) => r.colour === colour && r.size === size).quantity as number;
}
async function setStock(request: APIRequestContext, baseURL: string, id: string, changes: object[]) {
  return request.put(`/api/admin/products/${id}/stock`, { headers: { origin: baseURL }, data: { changes } });
}
const post = (request: APIRequestContext, baseURL: string, body: object) => request.post("/api/orders", { headers: { origin: baseURL }, data: body });

test.beforeEach(async ({ request, baseURL }) => { await adminLogin(request, baseURL!); });

test("parallel orders never sell more pairs than exist", async ({ request, baseURL }) => {
  expect((await setStock(request, baseURL!, "metro", [{ colour: "Steel", size: 38, quantity: 3 }])).ok()).toBeTruthy();
  const results = await Promise.all(Array.from({ length: 10 }, () => post(request, baseURL!, order([{ id: "metro", col: "Steel", size: 38, q: 1 }]))));
  const codes = results.map(r => r.status());
  expect(codes.filter(c => c === 201)).toHaveLength(3);
  expect(codes.filter(c => c !== 201).every(c => c === 400 || c === 409)).toBeTruthy();
  for (const r of results.filter(r => r.status() !== 201)) expect((await r.json()).error).toMatch(/sold out/);
  expect(await stockOf(request, "metro", "Steel", 38)).toBe(0);
  // The catalogue now tells shoppers which variant is gone, without revealing counts
  const p = await (await request.get("/api/products/metro")).json();
  expect(p.soldOut).toContain("Steel|38");
  expect(JSON.stringify(p)).not.toContain("quantity");
});

test("parallel orders for the last pairs of several sizes take all or nothing", async ({ request, baseURL }) => {
  await setStock(request, baseURL!, "metro", [{ colour: "Ember", size: 36, quantity: 1 }, { colour: "Ember", size: 37, quantity: 5 }]);
  // Each order wants EU 36 and EU 37. Only one can get EU 36, and the others must not take EU 37 either.
  const results = await Promise.all(Array.from({ length: 4 }, () => post(request, baseURL!, order([{ id: "metro", col: "Ember", size: 37, q: 1 }, { id: "metro", col: "Ember", size: 36, q: 1 }]))));
  expect(results.filter(r => r.status() === 201)).toHaveLength(1);
  expect(await stockOf(request, "metro", "Ember", 36)).toBe(0);
  expect(await stockOf(request, "metro", "Ember", 37)).toBe(4);
});

test("asking for more pairs than are left is refused with how to fix it", async ({ request, baseURL }) => {
  await setStock(request, baseURL!, "metro", [{ colour: "Ember", size: 38, quantity: 2 }]);
  const r = await post(request, baseURL!, order([{ id: "metro", col: "Ember", size: 38, q: 3 }]));
  expect(r.status()).toBe(400);
  expect((await r.json()).error).toMatch(/Only a few pairs.*Lower the quantity/);
  // The same variant on two lines counts together
  const split = await post(request, baseURL!, order([{ id: "metro", col: "Ember", size: 38, q: 2 }, { id: "metro", col: "Ember", size: 38, q: 1 }]));
  expect(split.status()).toBe(400);
  expect(await stockOf(request, "metro", "Ember", 38)).toBe(2);
});

test("cancelling returns the pairs exactly once, and a cancelled order stays cancelled", async ({ request, baseURL }) => {
  await setStock(request, baseURL!, "metro", [{ colour: "Steel", size: 39, quantity: 4 }]);
  const placed = await post(request, baseURL!, order([{ id: "metro", col: "Steel", size: 39, q: 2 }]));
  expect(placed.status()).toBe(201);
  const { number } = await placed.json();
  expect(await stockOf(request, "metro", "Steel", 39)).toBe(2);
  const o = (await (await request.get("/api/admin/orders")).json()).find((x: any) => x.number === number);
  const patch = (status: string) => request.patch("/api/admin/orders/" + o.id, { headers: { origin: baseURL! }, data: { status } });
  expect((await patch("confirmed")).ok()).toBeTruthy();
  expect(await stockOf(request, "metro", "Steel", 39)).toBe(2);
  const [a, b] = await Promise.all([patch("cancelled"), patch("cancelled")]);
  expect(a.ok() && b.ok()).toBeTruthy();
  expect(await stockOf(request, "metro", "Steel", 39)).toBe(4);
  const reopen = await patch("new");
  expect(reopen.status()).toBe(409);
  expect((await reopen.json()).error).toMatch(/cannot be reopened/);
  expect(await stockOf(request, "metro", "Steel", 39)).toBe(4);
});

test("an owner's stock edit never overwrites a sale made meanwhile", async ({ request, baseURL }) => {
  await setStock(request, baseURL!, "metro", [{ colour: "Steel", size: 40, quantity: 4 }]);
  const seen = await stockOf(request, "metro", "Steel", 40);
  expect((await post(request, baseURL!, order([{ id: "metro", col: "Steel", size: 40, q: 1 }]))).status()).toBe(201);
  const stale = await setStock(request, baseURL!, "metro", [{ colour: "Steel", size: 40, quantity: 10, expected: seen }]);
  expect(stale.status()).toBe(409);
  expect(await stockOf(request, "metro", "Steel", 40)).toBe(3);
  expect((await setStock(request, baseURL!, "metro", [{ colour: "Steel", size: 40, quantity: 10, expected: 3 }])).ok()).toBeTruthy();
  expect(await stockOf(request, "metro", "Steel", 40)).toBe(10);
  // Bad counts and unknown variants are refused
  for (const c of [{ colour: "Steel", size: 40, quantity: -1 }, { colour: "Steel", size: 40, quantity: 1.5 }, { colour: "Steel", size: 40, quantity: "5" }, { colour: "Gold", size: 40, quantity: 1 }, { colour: "Steel", size: 99, quantity: 1 }]) {
    expect((await setStock(request, baseURL!, "metro", [c])).status(), JSON.stringify(c)).toBe(400);
  }
});

test("a product with no pairs left shows as unavailable and cannot be ordered", async ({ page, request, baseURL }) => {
  const mini = (await (await request.get("/api/admin/products")).json()).find((p: any) => p.id === "mini");
  await setStock(request, baseURL!, "mini", mini.stock.map((r: any) => ({ colour: r.colour, size: r.size, quantity: 0 })));
  expect((await post(request, baseURL!, order([{ id: "mini", col: "Ember", size: 30, q: 1 }]))).status()).toBe(400);
  await page.goto("/product/mini");
  await expect(page.locator(".buyrow").getByRole("button", { name: "Unavailable" })).toBeDisabled();
});

test("sold-out sizes cannot be chosen in the shop", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/product/court");
  const sizes = page.locator(".sizes");
  await expect(sizes.getByRole("button", { name: "40", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Rose", exact: true }).click();
  // Every Rose size is sold out in the sample stock
  await expect(sizes.getByRole("button", { name: "EU 40, sold out in Rose" })).toBeDisabled();
  expect(await sizes.getByRole("button", { disabled: false }).count()).toBe(0);
  // Choosing a size, then a colour where that size is sold out, clears the choice
  await page.goto("/product/volt");
  await expect(sizes.getByRole("button", { name: "EU 44, sold out in Ember" })).toBeDisabled(); // opens on Ember
  await page.getByRole("button", { name: "Midnight", exact: true }).click();
  await sizes.getByRole("button", { name: "44", exact: true }).click();
  await page.getByRole("button", { name: "Ember", exact: true }).click();
  await expect(sizes.getByRole("button", { name: "EU 44, sold out in Ember" })).toBeDisabled();
  await page.locator(".buyrow").getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByText("Choose a size first.")).toBeVisible();
  // Quick add on the shop grid uses the first colour
  await page.goto("/shop");
  const card = page.locator("article", { has: page.getByRole("link", { name: "Stride Volt" }) });
  await card.getByRole("button", { name: "Add to bag" }).click();
  await expect(card.getByRole("button", { name: "EU 44, sold out" })).toBeDisabled();
  expect(errors).toEqual([]);
});

test("checkout explains a size that sold out while it was in the bag", async ({ page, request, baseURL }) => {
  await setStock(request, baseURL!, "metro", [{ colour: "Ember", size: 41, quantity: 2 }]);
  await page.goto("/product/metro");
  await page.getByRole("button", { name: "Ember", exact: true }).click();
  await page.locator(".sizes").getByRole("button", { name: "41", exact: true }).click();
  await page.locator(".buyrow").getByRole("button", { name: "Add to bag" }).click();
  const bag = page.getByRole("dialog", { name: "Shopping bag" });
  await bag.getByRole("button", { name: "Proceed to checkout" }).click();
  // Someone else buys the last pairs
  await setStock(request, baseURL!, "metro", [{ colour: "Ember", size: 41, quantity: 0 }]);
  await bag.getByLabel("Full name").fill("Stock Test");
  await bag.getByLabel("Mobile number").fill(nextPhone());
  await bag.getByRole("button", { name: "Place order" }).click();
  await expect(bag.getByRole("alert")).toContainText("has just sold out");
});

test("a double-tapped Place order creates one order", async ({ page, request }) => {
  const before = (await (await request.get("/api/admin/orders")).json()).length;
  await page.goto("/product/breeze");
  await page.locator(".sizes").getByRole("button", { name: "38", exact: true }).click();
  await page.locator(".buyrow").getByRole("button", { name: "Add to bag" }).click();
  const bag = page.getByRole("dialog", { name: "Shopping bag" });
  await bag.getByRole("button", { name: "Proceed to checkout" }).click();
  await bag.getByLabel("Full name").fill("Double Tap");
  await bag.getByLabel("Mobile number").fill(nextPhone());
  // Two submits in the same moment, before the page can disable the button
  await bag.locator("form").evaluate((f: HTMLFormElement) => { f.requestSubmit(); f.requestSubmit(); });
  await expect(bag.getByRole("heading", { name: "Order placed" })).toBeVisible();
  await page.waitForTimeout(500);
  const after = await (await request.get("/api/admin/orders")).json();
  expect(after.length).toBe(before + 1);
  expect(after[0].customerName).toBe("Double Tap");
});

test("the owner can change stock from the product page", async ({ page, baseURL }) => {
  const errors = watchErrors(page);
  await adminLogin(page.request, baseURL!);
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Products" }).click();
  const row = page.getByRole("row").filter({ hasText: "Ease Ballet" });
  await expect(row).toContainText("pairs in stock");
  await row.getByRole("button", { name: "Edit" }).click();
  const cell = page.getByLabel("Black, EU 35, pairs");
  await expect(cell).toHaveValue("4");
  await cell.fill("7");
  await page.getByRole("button", { name: "Save stock (1 changed)" }).click();
  await expect(page.getByText("Stock saved.")).toBeVisible();
  expect(await stockOf(page.request, "ease", "Black", 35)).toBe(7);
  await cell.fill("-2");
  await expect(page.getByText("Enter whole numbers of pairs")).toBeVisible();
  await expect(page.getByRole("button", { name: /Save stock/ })).toBeDisabled();
  expect(errors).toEqual([]);
});
