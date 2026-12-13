import { z } from "zod";
import { EMAIL_INVALID, optional, optionalText, requiredText } from "./fields";

export const contactSchema = z.object({
  first_name: requiredText("Įveskite vardą."),
  last_name: optionalText,
  email: optional(z.email({ error: EMAIL_INVALID })),
  phone: optionalText,
  company_id: optional(z.uuid({ error: "Pasirinkta netinkama įmonė." })),
});

export type ContactInput = z.infer<typeof contactSchema>;
