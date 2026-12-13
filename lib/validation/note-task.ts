import { z } from "zod";
import { optional, requiredText } from "./fields";

export const noteSchema = z.object({
  body: requiredText("Įveskite užrašo tekstą."),
});

export const taskSchema = z.object({
  title: requiredText("Įveskite užduoties pavadinimą."),
  // ISO calendar date (YYYY-MM-DD), as sent by <input type="date">.
  due_date: optional(z.iso.date({ error: "Neteisinga data." })),
});

export type NoteInput = z.infer<typeof noteSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
