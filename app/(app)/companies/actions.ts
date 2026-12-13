"use server";

import { revalidatePath } from "next/cache";
import {
  authenticate,
  DELETE_FAILED,
  firstIssue,
  SAVE_FAILED,
  type ActionState,
} from "@/lib/action-state";
import { companySchema } from "@/lib/validation/company";

const NOT_FOUND = "Įmonė nerasta.";

function parseCompany(formData: FormData) {
  return companySchema.safeParse({
    name: formData.get("name"),
    website: formData.get("website"),
    notes: formData.get("notes"),
  });
}

// Company names also appear on contact pages and deal cards.
function revalidateCompany(id?: string) {
  revalidatePath("/companies");
  if (!id) return;
  revalidatePath(`/companies/${id}`);
  revalidatePath("/contacts");
  revalidatePath("/contacts/[id]", "page");
  revalidatePath("/deals");
}

export async function createCompany(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseCompany(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  // user_id is filled by the database (default auth.uid()).
  const { error } = await auth.supabase.from("companies").insert(parsed.data);
  if (error) return { error: SAVE_FAILED };

  revalidateCompany();
  return { ok: true };
}

export async function updateCompany(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseCompany(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  // RLS limits the update to the user's own rows; no row back means "not yours or gone".
  const { data, error } = await auth.supabase
    .from("companies")
    .update(parsed.data)
    .eq("id", id)
    .select("id");
  if (error) return { error: SAVE_FAILED };
  if (!data?.length) return { error: NOT_FOUND };

  revalidateCompany(id);
  return { ok: true };
}

// Contacts and deals of the company stay; their company_id becomes empty (on delete set null).
export async function deleteCompany(id: string): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;

  const { data, error } = await auth.supabase.from("companies").delete().eq("id", id).select("id");
  if (error) return { error: DELETE_FAILED };
  if (!data?.length) return { error: NOT_FOUND };

  revalidateCompany(id);
  return { ok: true };
}
