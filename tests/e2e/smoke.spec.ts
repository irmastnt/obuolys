import { expect, test } from "@playwright/test";

// Fast CI smoke check: a user can log in and create a contact. The full flows live in the other specs.
test("smoke: prisijungimas ir kontakto sukūrimas", async ({ page }) => {
  const email = `smoke-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const password = "slaptas123";

  // A fresh user is needed to log in, so register first and log out.
  await page.goto("/signup");
  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(password);
  await page.getByRole("button", { name: "Užsiregistruoti" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await page.getByRole("button", { name: "Atsijungti" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(password);
  await page.getByRole("button", { name: "Prisijungti" }).click();
  await expect(page).toHaveURL(/\/deals$/);

  await page.goto("/contacts");
  await page.getByRole("button", { name: "Naujas kontaktas" }).click();
  await page.getByLabel("Vardas").fill("Ona");
  await page.getByLabel("Pavardė").fill("Smoke");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Kontaktas sukurtas.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ona Smoke" })).toBeVisible();
});
