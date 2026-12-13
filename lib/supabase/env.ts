// Reads the public Supabase settings. Only the publishable key is used in app code.
export function supabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url) throw new Error("Missing env var NEXT_PUBLIC_SUPABASE_URL (see .env.example)");
  if (!key) throw new Error("Missing env var NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see .env.example)");
  return { url, key };
}
