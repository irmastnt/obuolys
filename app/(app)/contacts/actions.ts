"use server";

import { revalidatePath } from "next/cache";
import {
  authenticate,
  DELETE_FAILED,
  firstIssue,
  SAVE_FAILED,
  type ActionState,
} from "@/lib/action-state";
import { contactSchema } from "@/lib/validation/contact";

const NOT_FOUND = "Kontaktas nerastas.";

function parseContact(formData: FormData) {
  return contactSchema.safeParse({
    first_name: formData.get("first_name"),
    last_name: formData.get("last_name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    company_id: formData.get("company_id"),
  });
}

// Contacts are listed on company pages, and their names appear on deal cards.
function revalidateContact(id?: string) {
  revalidatePath("/contacts");
  revalidatePath("/companies/[id]", "page");
  if (!id) return;
  revalidatePath(`/contacts/${id}`);
  revalidatePath("/deals");
}

export async function createContact(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseContact(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  // user_id is filled by the database; RLS rejects a company that belongs to someone else.
  const { error } = await auth.supabase.from("contacts").insert(parsed.data);
  if (error) return { error: SAVE_FAILED };

  revalidateContact();
  return { ok: true };
}

export async function updateContact(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseContact(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  // RLS limits the update to the user's own rows; no row back means "not yours or gone".
  const { data, error } = await auth.supabase
    .from("contacts")
    .update(parsed.data)
    .eq("id", id)
    .select("id");
  if (error) return { error: SAVE_FAILED };
  if (!data?.length) return { error: NOT_FOUND };

  revalidateContact(id);
  return { ok: true };
}

export async function deleteContact(id: string): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;

  const { data, error } = await auth.supabase.from("contacts").delete().eq("id", id).select("id");
  if (error) return { error: DELETE_FAILED };
  if (!data?.length) return { error: NOT_FOUND };

  revalidateContact(id);
  return { ok: true };
}
