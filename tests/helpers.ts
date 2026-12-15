import { expect, type Page, type APIRequestContext } from "@playwright/test";
import { ADMIN_PASSWORD } from "../playwright.config";

/** Collects console errors and failed requests so each test can assert there were none */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push(e.message));
  return errors;
}

export async function addToBag(page: Page, productId: string, size: string) {
  await page.goto("/product/" + productId);
  await page.locator(".sizes").getByRole("button", { name: size, exact: true }).click();
  await page.locator(".buyrow").getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByRole("dialog", { name: "Shopping bag" })).toBeVisible();
}

export async function adminLogin(request: APIRequestContext, baseURL: string) {
  const r = await request.post("/api/admin/login", { data: { password: ADMIN_PASSWORD }, headers: { origin: baseURL } });
  expect(r.ok()).toBeTruthy();
}
