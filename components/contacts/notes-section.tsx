import { createNote, deleteNote, updateNote } from "@/app/(app)/contacts/[id]/actions";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { FormDialog } from "@/components/app/form-dialog";
import { TextAreaField } from "@/components/app/form-field";
import { formatActivityDate } from "@/lib/activity";
import type { Tables } from "@/lib/supabase/database.types";

type Note = Pick<Tables<"notes">, "id" | "body" | "created_at">;

type NotesSectionProps = { contactId: string; notes: Note[] };

export function NotesSection({ contactId, notes }: NotesSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Užrašai</h2>
        <NoteForm contactId={contactId} />
      </div>
      {notes.length === 0 ? (
        <p className="text-muted-foreground text-sm">Užrašų dar nėra.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {notes.map((note) => (
            <li key={note.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
              <div className="flex flex-col gap-1">
                <p className="whitespace-pre-wrap">{note.body}</p>
                <span className="text-muted-foreground text-xs">
                  {formatActivityDate(note.created_at)}
                </span>
              </div>
              <div className="flex shrink-0 gap-2">
                <NoteForm contactId={contactId} note={note} />
                <ConfirmDelete
                  title="Ištrinti užrašą?"
                  description="Užrašas bus ištrintas visam laikui."
                  action={deleteNote.bind(null, contactId, note.id)}
                  successMessage="Užrašas ištrintas."
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Without a note the dialog creates a new one.
function NoteForm({ contactId, note }: { contactId: string; note?: Note }) {
  return (
    <FormDialog
      title={note ? "Redaguoti užrašą" : "Naujas užrašas"}
      triggerLabel={note ? "Redaguoti" : "Naujas užrašas"}
      triggerVariant={note ? "outline" : "default"}
      successMessage={note ? "Užrašas atnaujintas." : "Užrašas pridėtas."}
      action={note ? updateNote.bind(null, contactId, note.id) : createNote.bind(null, contactId)}
    >
      <TextAreaField label="Tekstas" name="body" defaultValue={note?.body} autoFocus />
    </FormDialog>
  );
}
