import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LOGIN_PATH } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Naujas slaptažodis | Mini CRM" };

// Reached after "Tęsti" on /auth/confirm, which signs the user in. proxy.ts already keeps
// logged-out visitors away; the page checks again on the server, like app/(app)/layout.tsx.
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect(LOGIN_PATH);
  // Shown so a user who opened someone else's link sees whose password this is (SEC-001).
  const email = data.claims.email;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">Naujas slaptažodis</CardTitle>
        <CardDescription>
          {email ? `Keičiate paskyros ${email} slaptažodį.` : "Įveskite naują slaptažodį."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResetPasswordForm />
      </CardContent>
    </Card>
  );
}
