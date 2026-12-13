import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { signUp } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Registracija | Mini CRM" };

export default function SignupPage() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">Registracija</CardTitle>
        <CardDescription>Sukurkite paskyrą. Slaptažodis turi būti bent 6 simbolių ilgio.</CardDescription>
      </CardHeader>
      <CardContent>
        <AuthForm
          action={signUp}
          submitLabel="Užsiregistruoti"
          pendingLabel="Registruojama…"
          autoCompleteMode="new-password"
          switchText="Jau turite paskyrą?"
          switchLinkLabel="Prisijunkite"
          switchHref="/login"
        />
      </CardContent>
    </Card>
  );
}
