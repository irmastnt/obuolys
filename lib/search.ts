// Escapes LIKE/ILIKE wildcards so user input matches literally.
export function escapeLike(q: string): string {
  return q.replace(/[\\%_]/g, "\\$&");
}

// Filter for supabase-js `.or()`: matches when any column contains `q` (case-insensitive).
// Inside or=(...) commas, dots, parentheses and colons have special meaning, so the value is
// wrapped in double quotes; inside quotes PostgREST needs `\` and `"` escaped with a backslash.
// Note: PostgREST treats `*` as a wildcard in like patterns and offers no escape for it.
export function ilikeAnyFilter(columns: readonly string[], q: string): string {
  const pattern = `%${escapeLike(q)}%`;
  const quoted = `"${pattern.replace(/[\\"]/g, "\\$&")}"`;
  return columns.map((column) => `${column}.ilike.${quoted}`).join(",");
}

// ?q= from searchParams: a single trimmed string; missing or repeated params give "".
export function searchQuery(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}
