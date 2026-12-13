import { describe, it, expect } from "vitest";
import { isOverdue, sortTasks, todayInVilnius } from "@/lib/tasks";

describe("isOverdue", () => {
  const today = "2026-12-13";

  it("is overdue when not done and the due date is before today", () => {
    expect(isOverdue({ due_date: "2026-12-12", done: false }, today)).toBe(true);
  });

  it("is not overdue on the due date itself (still the whole day)", () => {
    expect(isOverdue({ due_date: "2026-12-13", done: false }, today)).toBe(false);
  });

  it("is not overdue for future dates, across month and year boundaries", () => {
    expect(isOverdue({ due_date: "2027-01-01", done: false }, today)).toBe(false);
    expect(isOverdue({ due_date: "2026-11-30", done: false }, "2026-12-01")).toBe(true);
  });

  it("is never overdue when done or without a due date", () => {
    expect(isOverdue({ due_date: "2020-01-01", done: true }, today)).toBe(false);
    expect(isOverdue({ due_date: null, done: false }, today)).toBe(false);
  });

  it("compares calendar dates as text, so the computer's time zone does not matter", () => {
    const original = process.env.TZ;
    try {
      for (const tz of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "Europe/Vilnius"]) {
        process.env.TZ = tz;
        expect(isOverdue({ due_date: "2026-12-12", done: false }, today)).toBe(true);
        expect(isOverdue({ due_date: "2026-12-13", done: false }, today)).toBe(false);
      }
    } finally {
      process.env.TZ = original;
    }
  });
});

describe("sortTasks", () => {
  const tasks = [
    { id: "a", due_date: null },
    { id: "b", due_date: "2026-12-20" },
    { id: "c", due_date: "2026-01-05" },
    { id: "d", due_date: null },
    { id: "e", due_date: "2026-12-20" },
  ];

  it("sorts by due date ascending with tasks without a date last, keeping order of ties", () => {
    expect(sortTasks(tasks).map((t) => t.id)).toEqual(["c", "b", "e", "a", "d"]);
  });

  it("does not change the original list", () => {
    const before = tasks.map((t) => t.id);
    sortTasks(tasks);
    expect(tasks.map((t) => t.id)).toEqual(before);
  });

  it("handles an empty list", () => {
    expect(sortTasks([])).toEqual([]);
  });
});

describe("todayInVilnius", () => {
  it("returns the Vilnius calendar date as YYYY-MM-DD", () => {
    // 23:30 UTC on 13 Dec is already 14 Dec in Vilnius (UTC+2).
    expect(todayInVilnius(new Date("2026-12-13T23:30:00Z"))).toBe("2026-12-14");
    expect(todayInVilnius(new Date("2026-07-01T10:00:00Z"))).toBe("2026-07-01");
  });
});
