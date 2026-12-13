import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "slaptas123";

async function signUp(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(PASSWORD);
  await page.getByRole("button", { name: "Užsiregistruoti" }).click();
  await expect(page).toHaveURL(/\/deals$/);
}

async function confirmDelete(page: Page) {
  await page.getByRole("button", { name: "Ištrinti" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Ištrinti" }).click();
}

// The dev server compiles each page on first visit, so navigations get extra time.
const NAVIGATION = { timeout: 30_000 };

test("įmonė → kontaktas → paieška → redagavimas → trynimas", async ({ page }) => {
  test.setTimeout(180_000);
  await signUp(page);

  // 1. Company: empty state, then create.
  await page.goto("/companies");
  await expect(page.getByText("Įmonių dar nėra")).toBeVisible();
  await page.getByRole("button", { name: "Nauja įmonė" }).click();
  // Empty name: Lithuanian validation message, dialog stays open.
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Įveskite įmonės pavadinimą." }),
  ).toBeVisible();
  await page.getByLabel("Pavadinimas").fill("UAB Ąžuolas");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Įmonė sukurta.")).toBeVisible();
  await expect(page.getByRole("link", { name: "UAB Ąžuolas" })).toBeVisible();

  // 2. Contact for that company. The last name has a quote and a comma (search quoting).
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Naujas kontaktas" }).click();
  await page.getByLabel("Vardas").fill("Jonas");
  await page.getByLabel("Pavardė").fill('O"Brien, Jr.');
  await page.getByLabel("El. paštas").fill("jonas@example.com");
  await page.getByRole("combobox", { name: "Įmonė" }).click();
  await page.getByRole("option", { name: "UAB Ąžuolas" }).click();
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Kontaktas sukurtas.")).toBeVisible();
  const contactLink = page.getByRole("link", { name: 'Jonas O"Brien, Jr.' });
  await expect(contactLink).toBeVisible();

  // 3. Search with ?q= via the form, including characters special to PostgREST filters.
  await page.getByLabel("Paieška").fill('"Brien, J');
  await page.getByRole("button", { name: "Ieškoti" }).click();
  await expect(page).toHaveURL(/\/contacts\?q=/, NAVIGATION);
  await expect(contactLink).toBeVisible();
  await page.goto("/contacts?q=" + encodeURIComponent("a,b)"));
  await expect(page.getByText("Pagal šią paiešką kontaktų nerasta.")).toBeVisible();
  await page.goto("/contacts?q=JONAS%40EXAMPLE");
  await expect(contactLink).toBeVisible();

  // 4. Contact page shows the company; edit the contact.
  await contactLink.click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}$/, NAVIGATION);
  await expect(page.getByRole("heading", { name: 'Jonas O"Brien, Jr.' })).toBeVisible();
  await expect(page.getByRole("link", { name: "UAB Ąžuolas" })).toBeVisible();
  await page.getByRole("button", { name: "Redaguoti" }).click();
  await page.getByLabel("Vardas").fill("Petras");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Kontaktas atnaujintas.")).toBeVisible();
  await expect(page.getByRole("heading", { name: 'Petras O"Brien, Jr.' })).toBeVisible();

  // 5. Company page lists the contact.
  await page.getByRole("link", { name: "UAB Ąžuolas" }).click();
  await expect(page).toHaveURL(/\/companies\/[0-9a-f-]{36}$/, NAVIGATION);
  await expect(page.getByRole("heading", { name: "UAB Ąžuolas" })).toBeVisible();
  await expect(page.getByRole("link", { name: 'Petras O"Brien, Jr.' })).toBeVisible();

  // 6. Delete the contact (with confirmation), then the company.
  await page.getByRole("link", { name: 'Petras O"Brien, Jr.' }).click();
  await expect(page.getByRole("heading", { name: 'Petras O"Brien, Jr.' })).toBeVisible(NAVIGATION);
  await confirmDelete(page);
  await expect(page).toHaveURL(/\/contacts$/, NAVIGATION);
  await expect(page.getByText("Kontaktas ištrintas.")).toBeVisible();
  await expect(page.getByText("Kontaktų dar nėra")).toBeVisible();

  await page.goto("/companies");
  await page.getByRole("link", { name: "UAB Ąžuolas" }).click();
  await expect(page.getByRole("heading", { name: "UAB Ąžuolas" })).toBeVisible(NAVIGATION);
  await page.getByRole("button", { name: "Ištrinti" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Atšaukti" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await confirmDelete(page);
  await expect(page).toHaveURL(/\/companies$/, NAVIGATION);
  await expect(page.getByText("Įmonė ištrinta.")).toBeVisible();
  await expect(page.getByText("Įmonių dar nėra")).toBeVisible();
});
