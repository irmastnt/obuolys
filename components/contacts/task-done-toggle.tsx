"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { toggleTaskDone } from "@/app/(app)/contacts/[id]/actions";

type TaskDoneToggleProps = { contactId: string; id: string; title: string; done: boolean };

// Checkbox that marks a task done or not done. It changes at once; if saving fails it
// returns to the saved value (`done`, refreshed by the page) and an error is shown.
export function TaskDoneToggle({ contactId, id, title, done }: TaskDoneToggleProps) {
  const [pending, startTransition] = useTransition();
  const [shownDone, setShownDone] = useOptimistic(done);

  function toggle() {
    startTransition(async () => {
      setShownDone(!done);
      const result = await toggleTaskDone(contactId, id, !done);
      if (result.error) toast.error(result.error);
    });
  }

  return (
    <input
      type="checkbox"
      aria-label={`Atlikta: ${title}`}
      checked={shownDone}
      onChange={toggle}
      disabled={pending}
      className="accent-primary size-4 shrink-0"
    />
  );
}
