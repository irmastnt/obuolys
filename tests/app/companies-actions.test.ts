import { describe, it, expect, vi, beforeEach } from "vitest";
import { createSupabaseMock, formData } from "./supabase-mock";

const db = createSupabaseMock();
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => db.client) }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { createCompany, deleteCompany, updateCompany } from "@/app/(app)/companies/actions";
import { NOT_SIGNED_IN } from "@/lib/auth/require-user";
import { DELETE_FAILED, SAVE_FAILED } from "@/lib/action-state";

const ID = "8f14e45f-ceea-467a-9575-6f0c1b2d3e4a";

beforeEach(() => {
  vi.clearAllMocks();
  db.signedIn();
  db.returns([{ id: ID }]);
});

describe("createCompany", () => {
  it("returns an error and touches no data when nobody is signed in", async () => {
    db.signedOut();
    const state = await createCompany({}, formData({ name: "UAB Ąžuolas" }));
    expect(state).toEqual({ error: NOT_SIGNED_IN });
    expect(db.client.from).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects a missing name without calling the database", async () => {
    const state = await createCompany({}, formData({ name: "  " }));
    expect(state.error).toBe("Įveskite įmonės pavadinimą.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("inserts validated data without user_id and revalidates the list", async () => {
    const state = await createCompany(
      {},
      formData({ name: " UAB Ąžuolas ", website: "", notes: "" }),
    );
    expect(state).toEqual({ ok: true });
    expect(db.client.from).toHaveBeenCalledWith("companies");
    expect(db.builder.insert).toHaveBeenCalledWith({
      name: "UAB Ąžuolas",
      website: null,
      notes: null,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/companies");
  });

  it("returns a Lithuanian error when the database fails", async () => {
    db.returns(null, { message: "boom" });
    const state = await createCompany({}, formData({ name: "UAB Ąžuolas" }));
    expect(state).toEqual({ error: SAVE_FAILED });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateCompany", () => {
  it("returns an error when nobody is signed in", async () => {
    db.signedOut();
    const state = await updateCompany(ID, {}, formData({ name: "UAB Ąžuolas" }));
    expect(state).toEqual({ error: NOT_SIGNED_IN });
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("rejects bad input without calling the database", async () => {
    const state = await updateCompany(ID, {}, formData({ name: "" }));
    expect(state.error).toBe("Įveskite įmonės pavadinimą.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("updates the row by id and revalidates the list and the company page", async () => {
    const state = await updateCompany(
      ID,
      {},
      formData({ name: "UAB Beržas", website: "berzas.lt" }),
    );
    expect(state).toEqual({ ok: true });
    expect(db.builder.update).toHaveBeenCalledWith({
      name: "UAB Beržas",
      website: "berzas.lt",
      notes: null,
    });
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/companies");
    expect(revalidatePath).toHaveBeenCalledWith(`/companies/${ID}`);
  });

  it("reports not found when RLS hides the row (another user's id)", async () => {
    db.returns([]);
    const state = await updateCompany(ID, {}, formData({ name: "UAB Beržas" }));
    expect(state).toEqual({ error: "Įmonė nerasta." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns a Lithuanian error when the database fails", async () => {
    db.returns(null, { message: "boom" });
    const state = await updateCompany(ID, {}, formData({ name: "UAB Beržas" }));
    expect(state).toEqual({ error: SAVE_FAILED });
  });
});

describe("deleteCompany", () => {
  it("returns an error when nobody is signed in", async () => {
    db.signedOut();
    expect(await deleteCompany(ID)).toEqual({ error: NOT_SIGNED_IN });
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("deletes by id and revalidates", async () => {
    expect(await deleteCompany(ID)).toEqual({ ok: true });
    expect(db.builder.delete).toHaveBeenCalled();
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/companies");
  });

  it("reports not found when nothing was deleted", async () => {
    db.returns([]);
    expect(await deleteCompany(ID)).toEqual({ error: "Įmonė nerasta." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns a Lithuanian error when the database fails", async () => {
    db.returns(null, { message: "boom" });
    expect(await deleteCompany(ID)).toEqual({ error: DELETE_FAILED });
  });
});
