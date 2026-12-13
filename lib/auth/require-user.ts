import { createClient } from "@/lib/supabase/server";

export const NOT_SIGNED_IN = "Prisijungimas nebegalioja. Prisijunkite iš naujo.";

// Every data-changing Server Action calls this first (FR-3b): proxy.ts alone is not enough,
// because Server Actions can be called directly with a POST request.
export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) throw new Error(NOT_SIGNED_IN);
  return { supabase, userId };
}
