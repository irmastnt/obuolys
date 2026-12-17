"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { confirmRecovery, type AuthState } from "../../actions";

export function ConfirmForm({ tokenHash }: { tokenHash: string }) {
  const [, formAction, pending] = useActionState(confirmRecovery, {} as AuthState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Tikrinama…" : "Tęsti"}
      </Button>
    </form>
  );
}
