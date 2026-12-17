import type { Metadata } from "next";
import Link from "next/link";
import { FORGOT_PATH } from "@/lib/auth/routes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { signIn } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Prisijungimas | Mini CRM" };

const CONFIRM_EMAIL =
  "Paskyra sukurta. Patvirtinimo laiškas išsiųstas jūsų el. pašto adresu. Paspauskite nuorodą laiške ir prisijunkite.";

type LoginPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const registered = (await searchParams).registered === "1";

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">Prisijungimas</CardTitle>
        <CardDescription>Įveskite el. pašto adresą ir slaptažodį.</CardDescription>
      </CardHeader>
      <CardContent>
        <AuthForm
          action={signIn}
          submitLabel="Prisijungti"
          pendingLabel="Jungiamasi…"
          autoCompleteMode="current-password"
          switchText="Neturite paskyros?"
          switchLinkLabel="Užsiregistruokite"
          switchHref="/signup"
          initialMessage={registered ? CONFIRM_EMAIL : undefined}
        />
        <p className="mt-4 text-center text-sm">
          <Link
            href={FORGOT_PATH}
            className="text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Pamiršote slaptažodį?
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
