"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ActionState } from "@/lib/action-state";

type FormAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

type FormDialogProps = {
  title: string;
  triggerLabel: string;
  triggerVariant?: "default" | "outline";
  // Accessible name when the visible label repeats on the page (e.g. many "Redaguoti" buttons).
  triggerAriaLabel?: string;
  successMessage: string;
  action: FormAction;
  // Form fields (inputs with `name`); defaults come from their defaultValue.
  children: ReactNode;
};

// Dialog with a create/edit form. Closes and shows a toast when the action succeeds.
export function FormDialog({ triggerVariant = "default", ...props }: FormDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={triggerVariant} aria-label={props.triggerAriaLabel} />}>
        {props.triggerLabel}
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
        </DialogHeader>
        {/* Rendered only while open, so every opening starts with a fresh form state. */}
        <DialogForm {...props} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function DialogForm({
  action,
  successMessage,
  children,
  onSaved,
}: FormDialogProps & { onSaved: () => void }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await action(prev, formData);
      if (result.ok) {
        toast.success(successMessage);
        onSaved();
      }
      return result;
    },
    {},
  );

  // Submitting via startTransition instead of <form action>: React resets a form after an
  // action, which would wipe what the user typed when validation fails.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    // noValidate: browser messages would be in English; the server returns Lithuanian ones.
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {children}
      {state.error && (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      )}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Atšaukti</DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Saugoma…" : "Išsaugoti"}
        </Button>
      </DialogFooter>
    </form>
  );
}
