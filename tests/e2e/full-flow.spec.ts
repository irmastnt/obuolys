import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "slaptas123";
// The first visit to each page can be slow, so navigations get extra time.
const NAVIGATION = { timeout: 30_000 };

async function signUp(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(PASSWORD);
  await page.getByRole("button", { name: "Užsiregistruoti" }).click();
  await expect(page).toHaveURL(/\/deals$/, NAVIGATION);
}

// The first click can land before React is ready, so it is repeated until the dialog opens.
async function openDialog(page: Page, button: string) {
  await expect(async () => {
    await page.getByRole("button", { name: button }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2_000 });
  }).toPass(NAVIGATION);
}

async function choose(page: Page, select: string, option: string) {
  await page.getByRole("combobox", { name: select }).click();
  await page.getByRole("option", { name: option }).click();
}

async function save(page: Page, message: string) {
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText(message)).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("visas kelias: registracija → įmonė → kontaktas → sandoris → „Derybos“ → istorija; kitas vartotojas nieko nemato", async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);
  await signUp(page);

  // 1. Company.
  await page.goto("/companies");
  await openDialog(page, "Nauja įmonė");
  await page.getByLabel("Pavadinimas").fill("UAB Obelis");
  await save(page, "Įmonė sukurta.");

  // 2. Contact at that company.
  await page.goto("/contacts");
  await openDialog(page, "Naujas kontaktas");
  await page.getByLabel("Vardas").fill("Ona");
  await choose(page, "Įmonė", "UAB Obelis");
  await save(page, "Kontaktas sukurtas.");

  // 3. Deal for the contact; the company comes from the contact.
  await page.goto("/deals");
  await openDialog(page, "Naujas sandoris");
  await page.getByLabel("Pavadinimas").fill("Sodo priežiūra");
  await page.getByLabel("Suma, €").fill("1200");
  await choose(page, "Kontaktas", "Ona");
  await save(page, "Sandoris sukurtas.");
  const card = page.getByTestId(/^deal-/).filter({ hasText: "Sodo priežiūra" });
  await expect(card).toContainText("Ona · UAB Obelis");

  // 4. Move to „Derybos“ through the edit dialog (dragging is covered in deals.spec.ts).
  await card.getByRole("button", { name: "Redaguoti" }).click();
  await choose(page, "Etapas", "Derybos");
  await save(page, "Sandoris atnaujintas.");
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Derybos" }).getByText("Sodo priežiūra"),
  ).toBeVisible(NAVIGATION);

  // 5. History on the contact page: created records and the stage change.
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Ona" }).click();
  await expect(page.getByRole("heading", { name: "Ona", level: 1 })).toBeVisible(NAVIGATION);
  const history = page.getByRole("region", { name: "Veiklos istorija" }).getByRole("listitem");
  await expect(history.filter({ hasText: "Pakeistas etapas" })).toContainText(
    "Sandoris „Sodo priežiūra“: Naujas → Derybos",
  );
  await expect(history.filter({ hasText: "Kontaktas „Ona“" })).toContainText("Sukurta");

  // 6. A second user, in a separate browser session, sees none of it.
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await signUp(otherPage);
  await expect(otherPage.getByText("Sandorių dar nėra")).toBeVisible();
  await otherPage.goto("/companies");
  await expect(otherPage.getByText("Įmonių dar nėra")).toBeVisible(NAVIGATION);
  await otherPage.goto("/contacts");
  await expect(otherPage.getByText("Kontaktų dar nėra")).toBeVisible(NAVIGATION);
  await other.close();
});
