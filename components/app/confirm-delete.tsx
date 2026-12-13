"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ActionState } from "@/lib/action-state";

type ConfirmDeleteProps = {
  // Dialog heading, e.g. "Ištrinti įmonę?"
  title: string;
  // What happens after deleting, e.g. which linked records stay.
  description: string;
  // Called after the user confirms; usually a bound Server Action.
  action: () => Promise<ActionState>;
  successMessage: string;
  triggerLabel?: string;
  confirmLabel?: string;
  // Where to go after deleting (e.g. back to the list from a detail page).
  redirectTo?: string;
};

export function ConfirmDelete({
  title,
  description,
  action,
  successMessage,
  triggerLabel = "Ištrinti",
  confirmLabel = "Ištrinti",
  redirectTo,
}: ConfirmDeleteProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function confirm() {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success(successMessage);
      if (redirectTo) router.replace(redirectTo);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" />}>{triggerLabel}</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />} disabled={pending}>
            Atšaukti
          </DialogClose>
          <Button variant="destructive" onClick={confirm} disabled={pending}>
            {pending ? "Trinama…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
