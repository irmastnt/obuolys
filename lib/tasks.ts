type DueDate = { due_date: string | null };

// Dates are "YYYY-MM-DD" strings: comparing them as text avoids time-zone shifts.
// `today` must be in the same format (the user's local calendar date).
export function isOverdue(task: DueDate & { done: boolean }, today: string): boolean {
  return !task.done && task.due_date !== null && task.due_date < today;
}

// By due date ascending, tasks without a date last. Returns a new array.
export function sortTasks<T extends DueDate>(tasks: readonly T[]): T[] {
  return [...tasks].sort((a, b) => {
    if (a.due_date === b.due_date) return 0;
    if (a.due_date === null) return 1;
    if (b.due_date === null) return -1;
    return a.due_date < b.due_date ? -1 : 1;
  });
}

// The user's calendar date in Lithuania, for isOverdue. The server runs in UTC, so
// near midnight its own date would be a day off.
const vilniusDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Vilnius",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInVilnius(now: Date = new Date()): string {
  return vilniusDate.format(now); // en-CA formats as YYYY-MM-DD
}
