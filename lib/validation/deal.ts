import { z } from "zod";
import { STAGE_VALUES } from "@/lib/deals";

// numeric(12,2): daugiausia 10 skaitmenų prieš kablelį.
const MAX_AMOUNT = 9999999999.99;

function blankToNull(value: unknown) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

// Vartotojas gali rašyti kablelį ("12,50") — paverčiame tašku.
function normalizeAmount(value: unknown) {
  const v = blankToNull(value);
  return typeof v === "string" ? v.replace(",", ".") : v;
}

function hasMaxTwoDecimals(n: number) {
  return Math.abs(Math.round(n * 100) - n * 100) < 1e-6;
}

const amount = z.preprocess(
  normalizeAmount,
  z.coerce
    .number({ error: "Suma turi būti skaičius" })
    .min(0, { error: "Suma negali būti neigiama" })
    .max(MAX_AMOUNT, { error: "Suma per didelė" })
    .refine(hasMaxTwoDecimals, {
      error: "Suma gali turėti ne daugiau kaip 2 skaitmenis po kablelio",
    })
    .nullable(),
);

const optionalId = (message: string) =>
  z.preprocess(blankToNull, z.uuid({ error: message }).nullable());

export const dealSchema = z
  .object({
    title: z.string().trim().min(1, { error: "Įveskite pavadinimą" }),
    amount,
    stage: z.enum(STAGE_VALUES, { error: "Pasirinkite etapą" }),
    contact_id: optionalId("Netinkamas kontaktas"),
    company_id: optionalId("Netinkama įmonė"),
  })
  // Dizainas 6.1: sandoris turi kontaktą, įmonę arba abu.
  .refine((d) => d.contact_id !== null || d.company_id !== null, {
    error: "Pasirinkite kontaktą, įmonę arba abu",
    path: ["contact_id"],
  });

export type DealInput = z.output<typeof dealSchema>;
