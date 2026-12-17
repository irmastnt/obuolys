"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LOGIN_PATH } from "@/lib/auth/routes";
import { requestPasswordReset, type AuthState } from "../actions";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, {} as AuthState);

  return (
    // noValidate: browser messages would be in English; the server returns Lithuanian ones.
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">El. paštas</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      {state.error && (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="text-muted-foreground text-sm">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Siunčiama…" : "Siųsti nuorodą"}
      </Button>
      <p className="text-center text-sm">
        <Link
          href={LOGIN_PATH}
          className="text-foreground font-medium underline underline-offset-4"
        >
          Grįžti į prisijungimą
        </Link>
      </p>
    </form>
  );
}
