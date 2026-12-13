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
