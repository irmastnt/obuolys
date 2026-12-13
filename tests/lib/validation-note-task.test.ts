import { describe, it, expect } from "vitest";
import { noteSchema, taskSchema } from "@/lib/validation/note-task";

describe("noteSchema", () => {
  it("accepts and trims note text, keeping inner line breaks", () => {
    expect(noteSchema.parse({ body: "  Paskambinti.\nAptarti kainą.  " })).toEqual({
      body: "Paskambinti.\nAptarti kainą.",
    });
  });

  it("requires note text (empty, whitespace or missing)", () => {
    for (const body of ["", " \n\t ", null]) {
      const result = noteSchema.safeParse({ body });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toEqual(["body"]);
        expect(result.error.issues[0].message).toBe("Įveskite užrašo tekstą.");
      }
    }
  });
});

describe("taskSchema", () => {
  it("accepts a title without a due date (empty → null)", () => {
    expect(taskSchema.parse({ title: " Išsiųsti pasiūlymą ", due_date: "" })).toEqual({
      title: "Išsiųsti pasiūlymą",
      due_date: null,
    });
    expect(taskSchema.parse({ title: "Skambutis" })).toEqual({ title: "Skambutis", due_date: null });
  });

  it("accepts a valid date, including 29 February in a leap year", () => {
    expect(taskSchema.parse({ title: "A", due_date: "2026-12-31" }).due_date).toBe("2026-12-31");
    expect(taskSchema.parse({ title: "A", due_date: "2028-02-29" }).due_date).toBe("2028-02-29");
  });

  it("requires the title", () => {
    const result = taskSchema.safeParse({ title: "   ", due_date: "2026-12-31" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(["title"]);
      expect(result.error.issues[0].message).toBe("Įveskite užduoties pavadinimą.");
    }
  });

  it("rejects malformed or impossible dates", () => {
    for (const due_date of ["31/12/2026", "2026-13-01", "2026-02-30", "rytoj"]) {
      const result = taskSchema.safeParse({ title: "A", due_date });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toEqual(["due_date"]);
        expect(result.error.issues[0].message).toBe("Neteisinga data.");
      }
    }
  });
});
