import { expect, test, type Locator, type Page } from "@playwright/test";

const PASSWORD = "slaptas123";
// The dev server compiles each page on first visit, so navigations get extra time.
const NAVIGATION = { timeout: 30_000 };

async function signUp(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(PASSWORD);
  await page.getByRole("button", { name: "Užsiregistruoti" }).click();
  await expect(page).toHaveURL(/\/deals$/, NAVIGATION);
}

// On a freshly started dev server the first click can land before React is ready,
// so the click is repeated until the dialog opens.
async function openDialog(page: Page, button: string) {
  await expect(async () => {
    await page.getByRole("button", { name: button }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2_000 });
  }).toPass(NAVIGATION);
}

async function createCompany(page: Page, name: string) {
  await page.goto("/companies");
  await openDialog(page, "Nauja įmonė");
  await page.getByLabel("Pavadinimas").fill(name);
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByRole("link", { name })).toBeVisible();
}

async function choose(page: Page, select: string, option: string) {
  await page.getByRole("combobox", { name: select }).click();
  await page.getByRole("option", { name: option }).click();
}

async function createDeal(page: Page, fields: { title: string; amount: string }) {
  await openDialog(page, "Naujas sandoris");
  await page.getByLabel("Pavadinimas").fill(fields.title);
  await page.getByLabel("Suma, €").fill(fields.amount);
}

const column = (page: Page, label: string) => page.getByRole("region", { name: label });
const card = (page: Page, title: string) => page.getByTestId(/^deal-/).filter({ hasText: title });

// dnd-kit starts a mouse drag after a 200 ms hold OR a 5 px move, but aborts if the pointer moves
// more than 10 px before the hold timer fires (it fires late under CPU load). So: press, nudge 6 px
// (activates by distance, stays within tolerance), then travel to the column.
async function dragTo(page: Page, source: Locator, target: Locator) {
  // A closing dialog's backdrop still covers the board and would swallow the press.
  await expect(page.getByRole("dialog")).toBeHidden();
  const from = await source.getByRole("paragraph").first().boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error("Kortelė arba stulpelis nematomi");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(300);
  await page.mouse.move(from.x + from.width / 2 + 6, from.y + from.height / 2, { steps: 2 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 20 });
  // Let dnd-kit register the column under the pointer before dropping.
  await page.waitForTimeout(300);
  await page.mouse.up();
}

test("sandoris: kūrimas su kontaktu, vilkimas, filtras, redagavimas, trynimas, istorija", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await signUp(page);
  await expect(page.getByText("Sandorių dar nėra")).toBeVisible();

  // 1. Two companies; a contact that works at the first one.
  await createCompany(page, "UAB Ąžuolas");
  await createCompany(page, "UAB Kriaušė");
  await page.goto("/contacts");
  await openDialog(page, "Naujas kontaktas");
  await page.getByLabel("Vardas").fill("Jonas");
  await choose(page, "Įmonė", "UAB Ąžuolas");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Kontaktas sukurtas.")).toBeVisible();

  // 2. Deal with only the contact: the company comes from the contact (FR-6a).
  await page.goto("/deals");
  await createDeal(page, { title: "Svetainė", amount: "2400" });
  await choose(page, "Kontaktas", "Jonas");
  await expect(page.getByRole("combobox", { name: "Įmonė" })).toContainText("Be įmonės");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Sandoris sukurtas.")).toBeVisible();
  const website = card(page, "Svetainė");
  await expect(website).toContainText("Jonas · UAB Ąžuolas");
  // "2 400 €": € after the amount; thousands and € split by non-breaking spaces (lt-LT).
  await expect(website).toContainText("2\u00a0400\u00a0€");

  // 3. A second deal with only a company; the amount uses a Lithuanian comma.
  await createDeal(page, { title: "Logotipas", amount: "150,5" });
  await choose(page, "Įmonė", "UAB Kriaušė");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(card(page, "Logotipas")).toContainText("150,50\u00a0€");
  await expect(column(page, "Naujas").getByRole("heading")).toHaveText("Naujas (2)");

  // 4. Drag to „Derybos“; the move is saved and survives a reload.
  await dragTo(page, website, column(page, "Derybos"));
  // Count, not the card text: dnd-kit briefly shows a copy of the card while it drops.
  await expect(column(page, "Derybos").getByRole("heading")).toHaveText("Derybos (1)");
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(column(page, "Derybos").getByText("Svetainė")).toBeVisible(NAVIGATION);
  await expect(column(page, "Naujas").getByText("Svetainė")).toBeHidden();

  // 5. Company filter (?company=) shows only that company's deals.
  await page.getByLabel("Įmonės filtras").selectOption({ label: "UAB Ąžuolas" });
  await page.getByRole("button", { name: "Rodyti" }).click();
  await expect(page).toHaveURL(/\/deals\?company=[0-9a-f-]{36}$/, NAVIGATION);
  await expect(card(page, "Svetainė")).toBeVisible();
  await expect(card(page, "Logotipas")).toBeHidden();
  // An invalid value is ignored: all deals are shown.
  await page.goto("/deals?company=ne-uuid");
  await expect(card(page, "Logotipas")).toBeVisible();

  // 6. Edit from the card, then delete with confirmation.
  await card(page, "Logotipas").getByRole("button", { name: "Redaguoti" }).click();
  await page.getByLabel("Pavadinimas").fill("Logotipas ir vizitinės");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Sandoris atnaujintas.")).toBeVisible();
  const renamed = card(page, "Logotipas ir vizitinės");
  await expect(renamed).toBeVisible();

  await renamed.getByRole("button", { name: "Redaguoti" }).click();
  await page.getByRole("button", { name: "Ištrinti sandorį" }).click();
  await page
    .getByRole("dialog", { name: "Ištrinti sandorį?" })
    .getByRole("button", { name: "Ištrinti" })
    .click();
  await expect(page.getByText("Sandoris ištrintas.")).toBeVisible();
  await expect(renamed).toBeHidden();
  await expect(card(page, "Svetainė")).toBeVisible();

  // 7. History (FR-6, DB triggers): the drag is a stage change on the contact and company pages,
  // and the deleted deal is still listed on its company's page.
  const history = page.getByRole("region", { name: "Veiklos istorija" });
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Jonas" }).click();
  await expect(page.getByRole("heading", { name: "Jonas", level: 1 })).toBeVisible(NAVIGATION);
  const stageEntry = history.getByRole("listitem").filter({ hasText: "Pakeistas etapas" });
  await expect(stageEntry).toContainText("Sandoris „Svetainė“: Naujas → Derybos");
  await expect(
    history.getByRole("listitem").filter({ hasText: "Kontaktas „Jonas“" }),
  ).toContainText("Sukurta");

  await page.goto("/companies");
  await page.getByRole("link", { name: "UAB Kriaušė" }).click();
  await expect(page.getByRole("heading", { name: "UAB Kriaušė", level: 1 })).toBeVisible(
    NAVIGATION,
  );
  await expect(history.getByRole("listitem").filter({ hasText: "Ištrinta" })).toContainText(
    "Sandoris „Logotipas ir vizitinės“",
  );
});
