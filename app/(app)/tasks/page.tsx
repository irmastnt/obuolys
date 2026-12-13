import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/app/empty-state";
import { contactName } from "@/components/contacts/contact-list";
import { TaskDoneToggle } from "@/components/contacts/task-done-toggle";
import { TaskDue } from "@/components/contacts/tasks-section";
import { createClient } from "@/lib/supabase/server";
import { sortTasks, todayInVilnius } from "@/lib/tasks";

export const metadata: Metadata = { title: "Užduotys | Mini CRM" };

// The layout checks the user; RLS returns only the user's own tasks.
export default async function TasksPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, due_date, done, contacts(id, first_name, last_name)")
    .eq("done", false)
    .order("due_date", { nullsFirst: false })
    .order("created_at");
  if (error) throw new Error("Nepavyko įkelti užduočių.");

  // The database already sorts; sortTasks keeps the rule (no date last) in one tested place.
  const tasks = sortTasks(data);
  const today = todayInVilnius();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Užduotys</h1>
      {tasks.length === 0 ? (
        <EmptyState
          title="Neatliktų užduočių nėra"
          description="Užduotis galite pridėti kontakto puslapyje. Čia matysite visas neatliktas, surikiuotas pagal terminą."
        />
      ) : (
        <ul className="divide-y rounded-xl border">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <div className="flex items-center gap-3">
                <TaskDoneToggle
                  contactId={task.contacts.id}
                  id={task.id}
                  title={task.title}
                  done={task.done}
                />
                <span className="font-medium">{task.title}</span>
                <TaskDue task={task} today={today} />
              </div>
              <Link href={`/contacts/${task.contacts.id}`} className="hover:underline">
                {contactName(task.contacts)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
