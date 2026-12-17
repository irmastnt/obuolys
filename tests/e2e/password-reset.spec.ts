import { expect, test, type Page } from "@playwright/test";

// Local Supabase catches every email in Mailpit. CI starts Supabase without it (`-x mailpit`).
const MAILPIT = "http://127.0.0.1:54324/api/v1";
const OLD_PASSWORD = "senas123";
const NEW_PASSWORD = "naujas123";

async function mailpitUp(): Promise<boolean> {
  try {
    return (await fetch(`${MAILPIT}/messages?limit=1`)).ok;
  } catch {
    return false;
  }
}

async function findMessageId(email: string): Promise<string | undefined> {
  const response = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  const { messages } = (await response.json()) as { messages: { ID: string }[] };
  return messages[0]?.ID;
}

// The link points at Supabase site_url (127.0.0.1); its path is opened on the server the tests use.
async function recoveryPath(email: string): Promise<string> {
  let id: string | undefined;
  await expect
    .poll(async () => (id = await findMessageId(email)), {
      message: "laiškas nepasiekė Mailpit (gal suveikė rate_limit.email_sent?)",
      timeout: 15_000,
    })
    .toBeTruthy();
  const message = (await (await fetch(`${MAILPIT}/message/${id}`)).json()) as {
    Subject: string;
    HTML: string;
  };
  expect(message.Subject).toBe("Slaptažodžio atkūrimas – Mini CRM");
  const href = message.HTML.match(/href="([^"]*\/auth\/confirm\?[^"]*)"/)?.[1] ?? "";
  expect(href, "laiške nėra nuorodos į /auth/confirm").toBeTruthy();
  const link = new URL(href.replaceAll("&amp;", "&"));
  expect(link.searchParams.get("type")).toBe("recovery");
  return `${link.pathname}${link.search}`;
}

async function logIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(password);
  await page.getByRole("button", { name: "Prisijungti" }).click();
}

test("slaptažodžio atkūrimas: laiškas → nuoroda → naujas slaptažodis → prisijungimas nauju", async ({
  page,
}) => {
  const mailpit = await mailpitUp();
  // Only CI runs Supabase without Mailpit (`-x mailpit`); locally a missing Mailpit is a failure, not a skip.
  test.skip(
    !mailpit && !!process.env.CI,
    "Mailpit nepasiekiamas (CI Supabase paleidžiamas be jo) - laiško negalima perskaityti.",
  );
  expect(mailpit, "Mailpit nepasiekiamas: paleisk `npx supabase start`.").toBe(true);
  const email = `e2e-reset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  await page.goto("/signup");
  await page.getByLabel("El. paštas").fill(email);
  await page.getByLabel("Slaptažodis").fill(OLD_PASSWORD);
  await page.getByRole("button", { name: "Užsiregistruoti" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await page.getByRole("button", { name: "Atsijungti" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByRole("link", { name: "Pamiršote slaptažodį?" }).click();
  // /login has an "El. paštas" field too: wait for the new page, or the email lands in the old one.
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByLabel("El. paštas").fill(email);
  await page.getByRole("button", { name: "Siųsti nuorodą" }).click();
  await expect(page.getByRole("status")).toHaveText(/išsiuntėme laišką slaptažodžiui atkurti/);

  const link = await recoveryPath(email);
  await page.goto(link);
  await page.getByRole("button", { name: "Tęsti" }).click();
  await expect(page).toHaveURL(/\/reset-password$/);
  await expect(page.getByText(`Keičiate paskyros ${email} slaptažodį.`)).toBeVisible();

  await page.getByLabel("Naujas slaptažodis").fill(NEW_PASSWORD);
  await page.getByLabel("Pakartokite slaptažodį").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Išsaugoti slaptažodį" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await expect(page.getByText("Slaptažodis pakeistas.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Atsijungti" }).click();
  await expect(page).toHaveURL(/\/login$/);

  // The link works once only.
  await page.goto(link);
  await page.getByRole("button", { name: "Tęsti" }).click();
  await expect(page).toHaveURL(/\/forgot-password\?expired=1$/);

  await logIn(page, email, OLD_PASSWORD);
  await expect(
    page.getByRole("alert").filter({ hasText: "Neteisingas el. pašto adresas arba slaptažodis." }),
  ).toBeVisible();
  await logIn(page, email, NEW_PASSWORD);
  await expect(page).toHaveURL(/\/deals$/);
});

test("netinkama atkūrimo nuoroda nukreipia į „nuoroda nebegalioja“", async ({ page }) => {
  // Wrong shape: rejected before the page even shows the button.
  await page.goto("/auth/confirm?token_hash=<script>&type=recovery");
  await expect(page).toHaveURL(/\/forgot-password\?expired=1$/);

  // Right shape but unknown to Supabase: rejected after "Tęsti".
  await page.goto(`/auth/confirm?token_hash=${"a1".repeat(28)}&type=recovery`);
  await page.getByRole("button", { name: "Tęsti" }).click();
  await expect(page).toHaveURL(/\/forgot-password\?expired=1$/);
  await expect(
    page.getByRole("alert").filter({ hasText: "Nuoroda nebegalioja arba jau panaudota." }),
  ).toBeVisible();
});
