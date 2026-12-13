"use server";

import { revalidatePath } from "next/cache";
import {
  authenticate,
  DELETE_FAILED,
  firstIssue,
  SAVE_FAILED,
  type ActionState,
} from "@/lib/action-state";
import { noteSchema, taskSchema } from "@/lib/validation/note-task";

const NOTE_NOT_FOUND = "Užrašas nerastas.";
const TASK_NOT_FOUND = "Užduotis nerasta.";

// Notes and tasks are shown on the contact page; open tasks also on /tasks.
function revalidateContact(contactId: string) {
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath("/tasks");
}

const parseNote = (formData: FormData) => noteSchema.safeParse({ body: formData.get("body") });

const parseTask = (formData: FormData) =>
  taskSchema.safeParse({ title: formData.get("title"), due_date: formData.get("due_date") });

// RLS limits writes to the user's own rows and contacts; no row back means "not yours or gone".
function result(
  { data, error }: { data: unknown[] | null; error: unknown },
  failed: string,
  notFound: string,
  contactId: string,
): ActionState {
  if (error) return { error: failed };
  if (!data?.length) return { error: notFound };
  revalidateContact(contactId);
  return { ok: true };
}

export async function createNote(
  contactId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseNote(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  // user_id is filled by the database; RLS rejects a contact that belongs to someone else.
  const { error } = await auth.supabase
    .from("notes")
    .insert({ ...parsed.data, contact_id: contactId });
  if (error) return { error: SAVE_FAILED };

  revalidateContact(contactId);
  return { ok: true };
}

export async function updateNote(
  contactId: string,
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseNote(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  const response = await auth.supabase.from("notes").update(parsed.data).eq("id", id).select("id");
  return result(response, SAVE_FAILED, NOTE_NOT_FOUND, contactId);
}

export async function deleteNote(contactId: string, id: string): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;

  const response = await auth.supabase.from("notes").delete().eq("id", id).select("id");
  return result(response, DELETE_FAILED, NOTE_NOT_FOUND, contactId);
}

export async function createTask(
  contactId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseTask(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  const { error } = await auth.supabase
    .from("tasks")
    .insert({ ...parsed.data, contact_id: contactId });
  if (error) return { error: SAVE_FAILED };

  revalidateContact(contactId);
  return { ok: true };
}

export async function updateTask(
  contactId: string,
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  const parsed = parseTask(formData);
  if (!parsed.success) return firstIssue(parsed.error);

  const response = await auth.supabase.from("tasks").update(parsed.data).eq("id", id).select("id");
  return result(response, SAVE_FAILED, TASK_NOT_FOUND, contactId);
}

export async function deleteTask(contactId: string, id: string): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;

  const response = await auth.supabase.from("tasks").delete().eq("id", id).select("id");
  return result(response, DELETE_FAILED, TASK_NOT_FOUND, contactId);
}

export async function toggleTaskDone(
  contactId: string,
  id: string,
  done: boolean,
): Promise<ActionState> {
  const auth = await authenticate();
  if ("error" in auth) return auth;
  // Server Actions can be called with any value, so check it is really true/false.
  if (typeof done !== "boolean") return { error: SAVE_FAILED };

  const response = await auth.supabase.from("tasks").update({ done }).eq("id", id).select("id");
  return result(response, SAVE_FAILED, TASK_NOT_FOUND, contactId);
}
