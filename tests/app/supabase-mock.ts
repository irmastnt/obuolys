import { vi } from "vitest";

// Chainable stand-in for the Supabase query builder: every method returns the builder,
// and awaiting it resolves to `result`. Calls are recorded for assertions.
export function createSupabaseMock() {
  const state = { result: { data: null as unknown, error: null as unknown } };
  const builder: Record<string, unknown> = {};
  for (const method of ["insert", "update", "delete", "select", "eq"]) {
    builder[method] = vi.fn(() => builder);
  }
  builder.then = (resolve: (value: unknown) => unknown) => resolve(state.result);

  const client = {
    auth: { getClaims: vi.fn() },
    from: vi.fn(() => builder),
  };

  return {
    client,
    builder: builder as Record<"insert" | "update" | "delete" | "select" | "eq", ReturnType<typeof vi.fn>>,
    signedIn() {
      client.auth.getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } }, error: null });
    },
    signedOut() {
      client.auth.getClaims.mockResolvedValue({ data: null, error: null });
    },
    returns(data: unknown, error: unknown = null) {
      state.result = { data, error };
    },
  };
}

export function formData(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}
