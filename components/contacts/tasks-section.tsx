import { createTask, deleteTask, updateTask } from "@/app/(app)/contacts/[id]/actions";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { FormDialog } from "@/components/app/form-dialog";
import { FormField } from "@/components/app/form-field";
import { TaskDoneToggle } from "@/components/contacts/task-done-toggle";
import { Badge } from "@/components/ui/badge";
import type { Tables } from "@/lib/supabase/database.types";
import { isOverdue } from "@/lib/tasks";
import { cn } from "@/lib/utils";

type Task = Pick<Tables<"tasks">, "id" | "title" | "due_date" | "done">;

// `today`: the user's date as YYYY-MM-DD (todayInVilnius), to mark overdue tasks.
type TasksSectionProps = { contactId: string; tasks: Task[]; today: string };

export function TasksSection({ contactId, tasks, today }: TasksSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Užduotys</h2>
        <TaskForm contactId={contactId} />
      </div>
      {tasks.length === 0 ? (
        <p className="text-muted-foreground text-sm">Užduočių dar nėra.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center justify-between gap-4 px-4 py-2 text-sm">
              <div className="flex items-center gap-3">
                <TaskDoneToggle
                  contactId={contactId}
                  id={task.id}
                  title={task.title}
                  done={task.done}
                />
                <span
                  className={cn("font-medium", task.done && "text-muted-foreground line-through")}
                >
                  {task.title}
                </span>
                <TaskDue task={task} today={today} />
              </div>
              <div className="flex shrink-0 gap-2">
                <TaskForm contactId={contactId} task={task} />
                <ConfirmDelete
                  title="Ištrinti užduotį?"
                  description="Užduotis bus ištrinta visam laikui."
                  action={deleteTask.bind(null, contactId, task.id)}
                  successMessage="Užduotis ištrinta."
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Due date (or "Be termino") with an "overdue" badge; also used on /tasks.
export function TaskDue({ task, today }: { task: Omit<Task, "id" | "title">; today: string }) {
  if (task.due_date === null) return <span className="text-muted-foreground">Be termino</span>;
  return (
    <span className="text-muted-foreground flex items-center gap-2">
      {task.due_date}
      {isOverdue(task, today) && <Badge variant="destructive">Vėluoja</Badge>}
    </span>
  );
}

// Without a task the dialog creates a new one.
function TaskForm({ contactId, task }: { contactId: string; task?: Task }) {
  return (
    <FormDialog
      title={task ? "Redaguoti užduotį" : "Nauja užduotis"}
      triggerLabel={task ? "Redaguoti" : "Nauja užduotis"}
      triggerVariant={task ? "outline" : "default"}
      successMessage={task ? "Užduotis atnaujinta." : "Užduotis pridėta."}
      action={task ? updateTask.bind(null, contactId, task.id) : createTask.bind(null, contactId)}
    >
      <FormField label="Pavadinimas" name="title" defaultValue={task?.title} autoFocus />
      <FormField label="Terminas" name="due_date" type="date" defaultValue={task?.due_date ?? ""} />
    </FormDialog>
  );
}
