import { describe, it, expect, vi, beforeEach } from "vitest";
import { createSupabaseMock, formData } from "./supabase-mock";

const db = createSupabaseMock();
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => db.client) }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import {
  createNote,
  createTask,
  deleteNote,
  deleteTask,
  toggleTaskDone,
  updateNote,
  updateTask,
} from "@/app/(app)/contacts/[id]/actions";
import { NOT_SIGNED_IN } from "@/lib/auth/require-user";
import { DELETE_FAILED, SAVE_FAILED } from "@/lib/action-state";

const CONTACT = "8f14e45f-ceea-467a-9575-6f0c1b2d3e4a";
const ID = "c9f0f895-fb98-4b91-8f3e-2b0d1c3a4e5f";

beforeEach(() => {
  vi.clearAllMocks();
  db.signedIn();
  db.returns([{ id: ID }]);
});

function expectRevalidated() {
  expect(revalidatePath).toHaveBeenCalledWith(`/contacts/${CONTACT}`);
  expect(revalidatePath).toHaveBeenCalledWith("/tasks");
}

describe("signed out", () => {
  it.each([
    ["createNote", () => createNote(CONTACT, {}, formData({ body: "Skambinti" }))],
    ["updateNote", () => updateNote(CONTACT, ID, {}, formData({ body: "Skambinti" }))],
    ["deleteNote", () => deleteNote(CONTACT, ID)],
    ["createTask", () => createTask(CONTACT, {}, formData({ title: "Paskambinti" }))],
    ["updateTask", () => updateTask(CONTACT, ID, {}, formData({ title: "Paskambinti" }))],
    ["deleteTask", () => deleteTask(CONTACT, ID)],
    ["toggleTaskDone", () => toggleTaskDone(CONTACT, ID, true)],
  ])("%s returns an error and touches no data", async (_name, run) => {
    db.signedOut();
    expect(await run()).toEqual({ error: NOT_SIGNED_IN });
    expect(db.client.from).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("notes", () => {
  it("rejects an empty note without calling the database", async () => {
    const state = await createNote(CONTACT, {}, formData({ body: "   " }));
    expect(state.error).toBe("Įveskite užrašo tekstą.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("creates a note for the contact and revalidates", async () => {
    const state = await createNote(CONTACT, {}, formData({ body: " Skambinti pirmadienį " }));
    expect(state).toEqual({ ok: true });
    expect(db.client.from).toHaveBeenCalledWith("notes");
    expect(db.builder.insert).toHaveBeenCalledWith({
      body: "Skambinti pirmadienį",
      contact_id: CONTACT,
    });
    expectRevalidated();
  });

  it("returns a Lithuanian error when saving fails", async () => {
    db.returns(null, { message: "boom" });
    const state = await createNote(CONTACT, {}, formData({ body: "Tekstas" }));
    expect(state).toEqual({ error: SAVE_FAILED });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("updates only the body, by id", async () => {
    const state = await updateNote(CONTACT, ID, {}, formData({ body: "Naujas" }));
    expect(state).toEqual({ ok: true });
    expect(db.builder.update).toHaveBeenCalledWith({ body: "Naujas" });
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expectRevalidated();
  });

  it("rejects bad input on update without calling the database", async () => {
    const state = await updateNote(CONTACT, ID, {}, formData({ body: "" }));
    expect(state.error).toBe("Įveskite užrašo tekstą.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("reports not found when RLS hides the note", async () => {
    db.returns([]);
    expect(await updateNote(CONTACT, ID, {}, formData({ body: "Naujas" }))).toEqual({
      error: "Užrašas nerastas.",
    });
    expect(await deleteNote(CONTACT, ID)).toEqual({ error: "Užrašas nerastas." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("deletes by id and revalidates", async () => {
    expect(await deleteNote(CONTACT, ID)).toEqual({ ok: true });
    expect(db.builder.delete).toHaveBeenCalled();
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expectRevalidated();
  });

  it("returns a Lithuanian error when deleting fails", async () => {
    db.returns(null, { message: "boom" });
    expect(await deleteNote(CONTACT, ID)).toEqual({ error: DELETE_FAILED });
  });
});

describe("tasks", () => {
  it("rejects a missing title or a bad date without calling the database", async () => {
    const noTitle = await createTask(CONTACT, {}, formData({ title: "" }));
    expect(noTitle.error).toBe("Įveskite užduoties pavadinimą.");
    const badDate = await createTask(CONTACT, {}, formData({ title: "A", due_date: "2026-13-40" }));
    expect(badDate.error).toBe("Neteisinga data.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("creates a task with an optional due date and revalidates", async () => {
    const state = await createTask(
      CONTACT,
      {},
      formData({ title: "Išsiųsti pasiūlymą", due_date: "2026-12-20" }),
    );
    expect(state).toEqual({ ok: true });
    expect(db.client.from).toHaveBeenCalledWith("tasks");
    expect(db.builder.insert).toHaveBeenCalledWith({
      title: "Išsiųsti pasiūlymą",
      due_date: "2026-12-20",
      contact_id: CONTACT,
    });
    expectRevalidated();
  });

  it("stores an empty due date as null", async () => {
    await createTask(CONTACT, {}, formData({ title: "Be termino", due_date: "" }));
    expect(db.builder.insert).toHaveBeenCalledWith({
      title: "Be termino",
      due_date: null,
      contact_id: CONTACT,
    });
  });

  it("returns a Lithuanian error when saving fails", async () => {
    db.returns(null, { message: "boom" });
    expect(await createTask(CONTACT, {}, formData({ title: "A" }))).toEqual({ error: SAVE_FAILED });
  });

  it("updates title and due date by id", async () => {
    const state = await updateTask(CONTACT, ID, {}, formData({ title: "B", due_date: "" }));
    expect(state).toEqual({ ok: true });
    expect(db.builder.update).toHaveBeenCalledWith({ title: "B", due_date: null });
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expectRevalidated();
  });

  it("rejects bad input on update without calling the database", async () => {
    const state = await updateTask(CONTACT, ID, {}, formData({ title: " " }));
    expect(state.error).toBe("Įveskite užduoties pavadinimą.");
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("reports not found when RLS hides the task", async () => {
    db.returns([]);
    expect(await updateTask(CONTACT, ID, {}, formData({ title: "B" }))).toEqual({
      error: "Užduotis nerasta.",
    });
    expect(await deleteTask(CONTACT, ID)).toEqual({ error: "Užduotis nerasta." });
    expect(await toggleTaskDone(CONTACT, ID, true)).toEqual({ error: "Užduotis nerasta." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("deletes by id and revalidates", async () => {
    expect(await deleteTask(CONTACT, ID)).toEqual({ ok: true });
    expect(db.builder.delete).toHaveBeenCalled();
    expectRevalidated();
  });

  it("returns a Lithuanian error when deleting fails", async () => {
    db.returns(null, { message: "boom" });
    expect(await deleteTask(CONTACT, ID)).toEqual({ error: DELETE_FAILED });
  });
});

describe("toggleTaskDone", () => {
  it.each([true, false])("sets done = %s and revalidates", async (done) => {
    expect(await toggleTaskDone(CONTACT, ID, done)).toEqual({ ok: true });
    expect(db.builder.update).toHaveBeenCalledWith({ done });
    expect(db.builder.eq).toHaveBeenCalledWith("id", ID);
    expectRevalidated();
  });

  it("rejects a value that is not true/false without calling the database", async () => {
    const state = await toggleTaskDone(CONTACT, ID, "yes" as unknown as boolean);
    expect(state).toEqual({ error: SAVE_FAILED });
    expect(db.client.from).not.toHaveBeenCalled();
  });

  it("returns a Lithuanian error when saving fails", async () => {
    db.returns(null, { message: "boom" });
    expect(await toggleTaskDone(CONTACT, ID, true)).toEqual({ error: SAVE_FAILED });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
