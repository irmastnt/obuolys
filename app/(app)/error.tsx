"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";
import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";

// Replaces Next's English default page when loading data fails. The raw error is only logged.
export default function AppError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      title="Nepavyko įkelti duomenų"
      description="Patikrinkite ryšį ir bandykite dar kartą."
      action={<Button onClick={() => unstable_retry()}>Bandyti dar kartą</Button>}
    />
  );
}
