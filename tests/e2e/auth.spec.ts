import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "slaptas123";

function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUp(page: Page, email: string) {
  await page.goto("/signup");
  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(PASSWORD);
  await page.getByRole("button", { name: "Užsiregistruoti" }).click();
  await expect(page).toHaveURL(/\/deals$/);
}

test("registracija nukreipia į /deals", async ({ page }) => {
  await signUp(page, uniqueEmail());
  await expect(page.getByRole("heading", { name: "Sandoriai" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Pagrindinis meniu" })).toBeVisible();
});

test("po registracijos su el. pašto patvirtinimu prisijungimo puslapis praneša apie išsiųstą laišką", async ({
  page,
}) => {
  await page.goto("/login?registered=1");
  await expect(page.getByRole("status")).toHaveText(/Patvirtinimo laiškas išsiųstas/);
  await page.goto("/login");
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("neprisijungęs lankytojas iš /contacts nukreipiamas į /login", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Prisijungti" })).toBeVisible();
});

test("atsijungus /deals nebepasiekiamas, o prisijungti vėl galima", async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);

  await page.getByRole("button", { name: "Atsijungti" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/deals");
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(PASSWORD);
  await page.getByRole("button", { name: "Prisijungti" }).click();
  await expect(page).toHaveURL(/\/deals$/);
});

test("neteisingas slaptažodis rodo klaidą lietuviškai", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("El. paštas").fill(uniqueEmail());
  await page.getByLabel("Slaptažodis").fill(PASSWORD);
  await page.getByRole("button", { name: "Prisijungti" }).click();
  // Next.js adds its own empty role="alert" route announcer, so filter by text.
  await expect(
    page.getByRole("alert").filter({ hasText: "Neteisingas el. pašto adresas arba slaptažodis." }),
  ).toBeVisible();
});

test("nuoroda „Pamiršote slaptažodį?“ iš /login veda į slaptažodžio atkūrimą", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Pamiršote slaptažodį?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByText("Slaptažodžio atkūrimas", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Grįžti į prisijungimą" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("neegzistuojantis adresas slaptažodžio atkūrime rodo neutralų pranešimą", async ({ page }) => {
  await page.goto("/forgot-password");
  // An unknown address sends no email, so this does not use up the local email limit.
  await page.getByLabel("El. paštas").fill(uniqueEmail());
  await page.getByRole("button", { name: "Siųsti nuorodą" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Jei šiuo adresu yra paskyra, išsiuntėme laišką slaptažodžiui atkurti. Patikrinkite el. paštą.",
  );
});

test("pasibaigusios nuorodos atveju slaptažodžio atkūrimas praneša apie tai", async ({ page }) => {
  await page.goto("/forgot-password?expired=1");
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Nuoroda nebegalioja arba jau panaudota. Paprašykite naujos." }),
  ).toBeVisible();
  await page.goto("/forgot-password");
  await expect(page.getByText("Nuoroda nebegalioja")).toHaveCount(0);
});
