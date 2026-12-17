import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LINK_EXPIRED_PATH } from "@/lib/auth/routes";
import { isTokenHash } from "@/lib/validation/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmForm } from "./confirm-form";

export const metadata: Metadata = {
  title: "Slaptažodžio atkūrimas | Mini CRM",
  // The address holds a one-time token: never send it to other sites.
  referrer: "no-referrer",
};

type ConfirmPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

// Opened from the password recovery email (supabase/templates/recovery.html).
// Only checks the link's shape: the token is used when the user presses "Tęsti" (confirmRecovery).
export default async function ConfirmPage({ searchParams }: ConfirmPageProps) {
  const { token_hash: tokenHash, type } = await searchParams;
  if (!isTokenHash(tokenHash) || type !== "recovery") {
    redirect(LINK_EXPIRED_PATH);
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">Slaptažodžio atkūrimas</CardTitle>
        <CardDescription>Paspauskite „Tęsti“ ir nustatykite naują slaptažodį.</CardDescription>
      </CardHeader>
      <CardContent>
        <ConfirmForm tokenHash={tokenHash} />
      </CardContent>
    </Card>
  );
}
