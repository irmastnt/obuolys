import { describe, it, expect, vi, beforeEach } from "vitest";
import { createSupabaseMock, formData } from "./supabase-mock";

const db = createSupabaseMock();
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => db.client) }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { createContact, deleteContact, updateContact } from "@/app/(app)/contacts/actions";
import { NOT_SIGNED_IN } from "@/lib/auth/require-user";
import { DELETE_FAILED, SAVE_FAILED } from "@/lib/action-state";

const ID = "8f14e45f-ceea-467a-9575-6f0c1b2d3e4a";
const COMPANY_ID = "1b2d3e4a-ceea-467a-9575-6f0c8f14e45f";

beforeEach(() => {
  vi.clearAllMocks();
  db.signedIn();
  db.returns([{ id: ID }]);
});

describe("createContact", () => {
  it("returns an error and touches no data when nobody is signed in", async () => {
    db.signedOut();
    const state = await createContact({}, formData({ first_name: "Jonas" }));
    expect(state).toEqual({ error: NOT_SIGNED_IN });
    expect(db.client.from).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects a missing first name without calling the database", async () => {
    const state = await createContact({}, formData({ first_name: "" }));
    expect(state.error).toBe("Įveskite vardą.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("rejects a malformed email without calling the database", async () => {
    const state = await createContact({}, formData({ first_name: "Jonas", email: "jonas@" }));
    expect(state.error).toBe("Neteisingas el. pašto adresas.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("inserts validated data and revalidates contacts and company pages", async () => {
    const state = await createContact(
      {},
      formData({
        first_name: " Jonas ",
        last_name: "",
        email: "jonas@example.com",
        phone: "",
        company_id: COMPANY_ID,
      }),
    );
    expect(state).toEqual({ ok: true });
    expect(db.client.from).toHaveBeenCalledWith("contacts");
    expect(db.builder.insert).toHaveBeenCalledWith({
      first_name: "Jonas",
      last_name: null,
      email: "jonas@example.com",
      phone: null,
      company_id: COMPANY_ID,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/contacts");
    expect(revalidatePath).toHaveBeenCalledWith("/companies/[id]", "page");
  });

  it("treats an empty company choice as no company", async () => {
    await createContact({}, formData({ first_name: "Jonas", company_id: "" }));
    expect(db.builder.insert).toHaveBeenCalledWith(expect.objectContaining({ company_id: null }));
  });

  it("returns a Lithuanian error when the database fails (e.g. a foreign company id)", async () => {
    db.returns(null, { message: "new row violates row-level security policy" });
    const state = await createContact(
      {},
      formData({ first_name: "Jonas", company_id: COMPANY_ID }),
    );
    expect(state).toEqual({ error: SAVE_FAILED });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateContact", () => {
  it("returns an error when nobody is signed in", async () => {
    db.signedOut();
    expect(await updateContact(ID, {}, formData({ first_name: "Jonas" }))).toEqual({
      error: NOT_SIGNED_IN,
    });
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("rejects bad input without calling the database", async () => {
    const state = await updateContact(
      ID,
      {},
      formData({ first_name: "Jonas", company_id: "ne-id" }),
    );
    expect(state.error).toBe("Pasirinkta netinkama įmonė.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("updates the row by id and revalidates the contact page", async () => {
    const state = await updateContact(ID, {}, formData({ first_name: "Petras" }));
    expect(state).toEqual({ ok: true });
    expect(db.builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ first_name: "Petras" }),
    );
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/contacts");
    expect(revalidatePath).toHaveBeenCalledWith(`/contacts/${ID}`);
  });

  it("reports not found when RLS hides the row", async () => {
    db.returns([]);
    expect(await updateContact(ID, {}, formData({ first_name: "Petras" }))).toEqual({
      error: "Kontaktas nerastas.",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns a Lithuanian error when the database fails", async () => {
    db.returns(null, { message: "boom" });
    expect(await updateContact(ID, {}, formData({ first_name: "Petras" }))).toEqual({
      error: SAVE_FAILED,
    });
  });
});

describe("deleteContact", () => {
  it("returns an error when nobody is signed in", async () => {
    db.signedOut();
    expect(await deleteContact(ID)).toEqual({ error: NOT_SIGNED_IN });
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("deletes by id and revalidates", async () => {
    expect(await deleteContact(ID)).toEqual({ ok: true });
    expect(db.builder.delete).toHaveBeenCalled();
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/contacts");
  });

  it("reports not found when nothing was deleted", async () => {
    db.returns([]);
    expect(await deleteContact(ID)).toEqual({ error: "Kontaktas nerastas." });
  });

  it("returns a Lithuanian error when the database fails", async () => {
    db.returns(null, { message: "boom" });
    expect(await deleteContact(ID)).toEqual({ error: DELETE_FAILED });
  });
});
