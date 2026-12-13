import { expect, test, type Page } from "@playwright/test";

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

async function createContact(page: Page, firstName: string) {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Naujas kontaktas" }).click();
  await page.getByLabel("Vardas").fill(firstName);
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Kontaktas sukurtas.")).toBeVisible();
  await page.getByRole("link", { name: firstName }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}$/, NAVIGATION);
}

// Since task 7 the contact page also lists notes and tasks in its history, so rows are looked up
// only inside the „Užrašai“ / „Užduotys“ section.
const section = (page: Page, heading: string) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
const noteRow = (page: Page, text: string) =>
  section(page, "Užrašai").getByRole("listitem").filter({ hasText: text });
const taskRow = (page: Page, text: string) =>
  section(page, "Užduotys").getByRole("listitem").filter({ hasText: text });

async function addTask(page: Page, title: string, dueDate?: string) {
  await page.getByRole("button", { name: "Nauja užduotis" }).click();
  await page.getByLabel("Pavadinimas").fill(title);
  if (dueDate) await page.getByLabel("Terminas").fill(dueDate);
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(taskRow(page, title)).toBeVisible();
}

test("užrašai ir užduotys kontakte, /tasks sąrašas", async ({ page }) => {
  test.setTimeout(180_000);
  await signUp(page);

  // Empty /tasks page.
  await page.goto("/tasks");
  await expect(page.getByText("Neatliktų užduočių nėra")).toBeVisible(NAVIGATION);

  await createContact(page, "Ona");
  await expect(page.getByText("Užrašų dar nėra.")).toBeVisible();
  await expect(page.getByText("Užduočių dar nėra.")).toBeVisible();

  // 1. Note: validation, create, edit, delete.
  await page.getByRole("button", { name: "Naujas užrašas" }).click();
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Įveskite užrašo tekstą." }),
  ).toBeVisible();
  await page.getByLabel("Tekstas").fill("Skambinti pirmadienį");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Užrašas pridėtas.")).toBeVisible();
  const note = noteRow(page, "Skambinti pirmadienį");
  await expect(note).toBeVisible();
  await note.getByRole("button", { name: "Redaguoti" }).click();
  await page.getByLabel("Tekstas").fill("Skambinti antradienį");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(page.getByText("Užrašas atnaujintas.")).toBeVisible();
  const edited = noteRow(page, "Skambinti antradienį");
  await edited.getByRole("button", { name: "Ištrinti" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ištrinti" }).click();
  await expect(page.getByText("Užrašas ištrintas.")).toBeVisible();
  await expect(page.getByText("Užrašų dar nėra.")).toBeVisible();

  // 2. Tasks: overdue, future, no date, and one to mark done.
  await addTask(page, "Be termino");
  await addTask(page, "Ateities užduotis", "2099-01-15");
  await addTask(page, "Pasenusi užduotis", "2020-01-10");
  await addTask(page, "Atliekama užduotis", "2099-01-01");
  const overdue = taskRow(page, "Pasenusi užduotis");
  await expect(overdue.getByText("Vėluoja", { exact: true })).toBeVisible();
  await expect(
    taskRow(page, "Ateities užduotis").getByText("Vėluoja", { exact: true }),
  ).toHaveCount(0);

  // 3. Mark one done: after a reload it is still on the contact page, checked.
  const toggle = page.getByRole("checkbox", { name: "Atlikta: Atliekama užduotis" });
  await toggle.check();
  // The tick shows at once; the checkbox is enabled again when saving has finished.
  await expect(toggle).toBeEnabled();
  await page.reload();
  await expect(toggle).toBeChecked(NAVIGATION);

  // 4. /tasks: only open tasks, by due date with no date last, overdue marked, contact link.
  await page.goto("/tasks");
  const rows = page.getByRole("listitem");
  await expect(rows).toHaveCount(3, NAVIGATION);
  await expect(rows.nth(0)).toContainText("Pasenusi užduotis");
  await expect(rows.nth(0)).toContainText("Vėluoja");
  await expect(rows.nth(1)).toContainText("Ateities užduotis");
  await expect(rows.nth(2)).toContainText("Be termino");
  await expect(page.getByText("Atliekama užduotis")).toHaveCount(0);

  // Marking done on /tasks removes it from the list.
  await page.getByRole("checkbox", { name: "Atlikta: Ateities užduotis" }).check();
  await expect(rows).toHaveCount(2);

  await rows.nth(0).getByRole("link", { name: "Ona" }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}$/, NAVIGATION);
  await expect(page.getByRole("heading", { name: "Ona" })).toBeVisible();
});
