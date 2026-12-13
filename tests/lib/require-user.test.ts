import { describe, it, expect, vi, beforeEach } from "vitest";

const getClaims = vi.fn();
const client = { auth: { getClaims } };

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => client),
}));

import { requireUser, NOT_SIGNED_IN } from "@/lib/auth/require-user";

beforeEach(() => {
  getClaims.mockReset();
});

describe("requireUser", () => {
  it("returns the user id from the JWT claims and the same client", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } }, error: null });
    const result = await requireUser();
    expect(result.userId).toBe("user-1");
    expect(result.supabase).toBe(client);
    expect(getClaims).toHaveBeenCalledOnce();
  });

  it("throws a Lithuanian error when there is no session", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await expect(requireUser()).rejects.toThrow(NOT_SIGNED_IN);
  });

  it("throws when the token is invalid", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "invalid JWT" } });
    await expect(requireUser()).rejects.toThrow(NOT_SIGNED_IN);
  });

  it("throws when claims have no subject", async () => {
    getClaims.mockResolvedValue({ data: { claims: {} }, error: null });
    await expect(requireUser()).rejects.toThrow(NOT_SIGNED_IN);
  });
});
