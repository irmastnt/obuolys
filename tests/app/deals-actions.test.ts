import { describe, it, expect, vi, beforeEach } from "vitest";

// Chainable Supabase query mock: every builder method returns the same object, and awaiting it
// resolves to `result`. `from` is the single entry point, so "no DB call" = from not called.
// `queue` (optional) gives one result per awaited query in order; then `result` is used.
type Result = { data?: unknown; error: unknown };
let result: Result = { data: null, error: null };
let queue: Result[] = [];
const query: Record<string, ReturnType<typeof vi.fn>> & PromiseLike<unknown> = {
  then: (resolve: (v: unknown) => unknown) =>
    Promise.resolve(queue.shift() ?? result).then(resolve),
} as never;
for (const m of ["insert", "update", "delete", "select", "eq"]) query[m] = vi.fn(() => query);
const from = vi.fn(() => query);

const requireUser = vi.fn();
vi.mock("@/lib/auth/require-user", () => ({
  NOT_SIGNED_IN: "Prisijungimas nebegalioja. Prisijunkite iš naujo.",
  requireUser: () => requireUser(),
}));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { createDeal, updateDeal, deleteDeal, moveDeal } from "@/app/(app)/deals/actions";

const SAVE_FAILED = "Nepavyko išsaugoti sandorio. Bandykite dar kartą.";
const NOT_FOUND = "Sandoris nerastas.";
const ID = "30000000-0000-4000-8000-00000000000b";
const CONTACT = "20000000-0000-4000-8000-00000000000b";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}
const validDeal = { title: "Svetainė", amount: "2400", stage: "new", contact_id: CONTACT };

beforeEach(() => {
  vi.clearAllMocks();
  result = { data: null, error: null };
  queue = [];
  requireUser.mockResolvedValue({ supabase: { from }, userId: "u1" });
});

describe("without a signed-in user", () => {
  beforeEach(() => {
    requireUser.mockRejectedValue(new Error("no user"));
  });

  it.each([
    ["createDeal", () => createDeal({}, form(validDeal))],
    ["updateDeal", () => updateDeal(ID, {}, form(validDeal))],
    ["deleteDeal", () => deleteDeal(ID)],
    ["moveDeal", () => moveDeal(ID, "won", 0)],
  ])("%s returns the sign-in error and touches nothing", async (_name, call) => {
    const state = await call();
    expect(state.error).toBe("Prisijungimas nebegalioja. Prisijunkite iš naujo.");
    expect(from).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("bad input", () => {
  it("createDeal rejects an empty title without a DB call", async () => {
    const state = await createDeal({}, form({ ...validDeal, title: " " }));
    expect(state.error).toBe("Įveskite pavadinimą.");
    expect(from).not.toHaveBeenCalled();
  });

  it("createDeal rejects a negative amount", async () => {
    const state = await createDeal({}, form({ ...validDeal, amount: "-1" }));
    expect(state.error).toBe("Suma negali būti neigiama.");
    expect(from).not.toHaveBeenCalled();
  });

  it("updateDeal rejects a malformed id", async () => {
    const state = await updateDeal("1; drop", {}, form(validDeal));
    expect(state.error).toBe("Sandoris nerastas.");
    expect(from).not.toHaveBeenCalled();
  });

  it("deleteDeal rejects a malformed id", async () => {
    expect((await deleteDeal("nope")).error).toBe("Sandoris nerastas.");
    expect(from).not.toHaveBeenCalled();
  });

  it.each([
    ["unknown stage", ID, "closed", 0, SAVE_FAILED],
    ["negative position", ID, "won", -1, SAVE_FAILED],
    ["fractional position", ID, "won", 1.5, SAVE_FAILED],
    ["malformed id", "x", "won", 0, NOT_FOUND],
  ])("moveDeal rejects %s", async (_name, id, stage, position, message) => {
    const state = await moveDeal(id as string, stage as never, position as number);
    expect(state.error).toBe(message);
    expect(from).not.toHaveBeenCalled();
  });
});

describe("success", () => {
  it("createDeal inserts at the end of its column and revalidates /deals", async () => {
    result = { data: [{ stage: "new", position: 3 }], error: null };
    const state = await createDeal({}, form(validDeal));
    expect(state).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith("deals");
    expect(query.insert).toHaveBeenCalledWith({
      title: "Svetainė",
      amount: 2400,
      stage: "new",
      contact_id: CONTACT,
      company_id: null,
      position: 4,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/deals");
  });

  it("updateDeal updates the fields of one deal", async () => {
    result = { data: [{ id: ID }], error: null };
    expect(await updateDeal(ID, {}, form(validDeal))).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith(expect.objectContaining({ title: "Svetainė" }));
    expect(query.eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/deals");
  });

  it("deleteDeal deletes one deal", async () => {
    result = { data: [{ id: ID }], error: null };
    expect(await deleteDeal(ID)).toEqual({ ok: true });
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/deals");
  });

  it("moveDeal saves stage and position", async () => {
    result = { data: [{ id: ID }], error: null };
    expect(await moveDeal(ID, "negotiation", 2)).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith({ stage: "negotiation", position: 2 });
    expect(query.eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/deals");
  });
});

describe("database problems", () => {
  it("moveDeal reports a deal it could not change (other user's or deleted)", async () => {
    result = { data: [], error: null };
    expect((await moveDeal(ID, "won", 0)).error).toBe("Sandoris nerastas.");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("createDeal stops when the column positions cannot be read", async () => {
    result = { data: null, error: { message: "boom" } };
    const state = await createDeal({}, form(validDeal));
    expect(state.error).toBe(SAVE_FAILED);
    expect(query.insert).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("createDeal reports a failed insert in Lithuanian", async () => {
    queue = [{ data: [], error: null }, { data: null, error: { message: "boom" } }];
    const state = await createDeal({}, form(validDeal));
    expect(query.insert).toHaveBeenCalled();
    expect(state.error).toBe(SAVE_FAILED);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("updateDeal reports a deal it could not change (other user's or deleted)", async () => {
    result = { data: [], error: null };
    expect((await updateDeal(ID, {}, form(validDeal))).error).toBe(NOT_FOUND);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("moveDeal reports a database error in Lithuanian", async () => {
    result = { data: null, error: { message: "boom" } };
    expect((await moveDeal(ID, "won", 0)).error).toBe(SAVE_FAILED);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("deleteDeal reports a database error in Lithuanian", async () => {
    result = { data: null, error: { message: "boom" } };
    expect((await deleteDeal(ID)).error).toBe("Nepavyko ištrinti sandorio. Bandykite dar kartą.");
  });
});
