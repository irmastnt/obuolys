"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthState } from "./actions";

type AuthFormProps = {
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  submitLabel: string;
  pendingLabel: string;
  autoCompleteMode: "current-password" | "new-password";
  switchText: string;
  switchLinkLabel: string;
  switchHref: string;
  // Shown before the first submit, e.g. "confirm your email" after sign-up.
  initialMessage?: string;
};

export function AuthForm(props: AuthFormProps) {
  const [state, formAction, pending] = useActionState(props.action, { message: props.initialMessage });

  return (
    // noValidate: browser messages would be in English; the server returns Lithuanian ones.
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">El. paštas</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Slaptažodis</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={props.autoCompleteMode}
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="text-sm text-muted-foreground">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? props.pendingLabel : props.submitLabel}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {props.switchText}{" "}
        <Link href={props.switchHref} className="font-medium text-foreground underline underline-offset-4">
          {props.switchLinkLabel}
        </Link>
      </p>
    </form>
  );
}
