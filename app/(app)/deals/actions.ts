"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { NOT_SIGNED_IN, requireUser } from "@/lib/auth/require-user";
import { nextPosition, STAGE_VALUES, type DealStage } from "@/lib/deals";
import { dealSchema, type DealInput } from "@/lib/validation/deal";

// Same shape as the other forms use (FormDialog, ConfirmDelete).
export type DealActionState = ActionState;

const NOT_FOUND = "Sandoris nerastas.";
const SAVE_FAILED = "Nepavyko išsaugoti sandorio. Bandykite dar kartą.";
const DELETE_FAILED = "Nepavyko ištrinti sandorio. Bandykite dar kartą.";

const idSchema = z.uuid();
const moveSchema = z.object({
  id: idSchema,
  stage: z.enum(STAGE_VALUES, { error: "Netinkamas etapas." }),
  position: z.number().int().min(0),
});

type Db = Awaited<ReturnType<typeof requireUser>>["supabase"];

// Every action starts here (FR-3b). requireUser throws without a user; we turn that into a message.
async function getDb(): Promise<Db | null> {
  try {
    return (await requireUser()).supabase;
  } catch {
    return null;
  }
}

function parseDeal(formData: FormData): { data: DealInput } | { error: string } {
  const parsed = dealSchema.safeParse({
    title: formData.get("title"),
    amount: formData.get("amount"),
    stage: formData.get("stage"),
    contact_id: formData.get("contact_id"),
    company_id: formData.get("company_id"),
  });
  return parsed.success ? { data: parsed.data } : { error: parsed.error.issues[0].message };
}

function done(): DealActionState {
  revalidatePath("/deals");
  return { ok: true };
}

// Update/delete return the changed rows: none means the deal is gone or belongs to someone else (RLS).
function rowResult(res: { data: unknown[] | null; error: unknown }, failed: string) {
  if (res.error) return { error: failed };
  if (!res.data?.length) return { error: NOT_FOUND };
  return done();
}

export async function createDeal(
  _prev: DealActionState,
  formData: FormData,
): Promise<DealActionState> {
  const supabase = await getDb();
  if (!supabase) return { error: NOT_SIGNED_IN };
  const input = parseDeal(formData);
  if ("error" in input) return { error: input.error };

  // New card goes to the end of its column.
  const column = await supabase
    .from("deals")
    .select("stage, position")
    .eq("stage", input.data.stage);
  if (column.error) return { error: SAVE_FAILED };
  const position = nextPosition(column.data ?? [], input.data.stage);

  const { error } = await supabase.from("deals").insert({ ...input.data, position });
  return error ? { error: SAVE_FAILED } : done();
}

// Bind the id in the form: updateDeal.bind(null, deal.id).
export async function updateDeal(
  id: string,
  _prev: DealActionState,
  formData: FormData,
): Promise<DealActionState> {
  const supabase = await getDb();
  if (!supabase) return { error: NOT_SIGNED_IN };
  if (!idSchema.safeParse(id).success) return { error: NOT_FOUND };
  const input = parseDeal(formData);
  if ("error" in input) return { error: input.error };

  const res = await supabase.from("deals").update(input.data).eq("id", id).select("id");
  return rowResult(res, SAVE_FAILED);
}

export async function deleteDeal(id: string): Promise<DealActionState> {
  const supabase = await getDb();
  if (!supabase) return { error: NOT_SIGNED_IN };
  if (!idSchema.safeParse(id).success) return { error: NOT_FOUND };

  const res = await supabase.from("deals").delete().eq("id", id).select("id");
  return rowResult(res, DELETE_FAILED);
}

// Called by the kanban board after a drag; position comes from nextPosition() on the client.
export async function moveDeal(
  id: string,
  stage: DealStage,
  position: number,
): Promise<DealActionState> {
  const supabase = await getDb();
  if (!supabase) return { error: NOT_SIGNED_IN };
  const parsed = moveSchema.safeParse({ id, stage, position });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].path[0] === "id" ? NOT_FOUND : SAVE_FAILED };
  }

  const res = await supabase
    .from("deals")
    .update({ stage: parsed.data.stage, position: parsed.data.position })
    .eq("id", parsed.data.id)
    .select("id");
  return rowResult(res, SAVE_FAILED);
}
