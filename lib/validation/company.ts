import { z } from "zod";
import { optionalText, requiredText } from "./fields";

export const companySchema = z.object({
  name: requiredText("Įveskite įmonės pavadinimą."),
  website: optionalText,
  notes: optionalText,
});

export type CompanyInput = z.infer<typeof companySchema>;
