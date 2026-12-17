import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Slaptažodžio atkūrimas | Mini CRM" };

const LINK_EXPIRED = "Nuoroda nebegalioja arba jau panaudota. Paprašykite naujos.";

type ForgotPasswordPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
  const expired = (await searchParams).expired === "1";

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">Slaptažodžio atkūrimas</CardTitle>
        <CardDescription>
          Įveskite el. pašto adresą. Atsiųsime nuorodą naujam slaptažodžiui nustatyti.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {expired && (
          <p role="alert" className="text-destructive text-sm">
            {LINK_EXPIRED}
          </p>
        )}
        <ForgotPasswordForm />
      </CardContent>
    </Card>
  );
}
