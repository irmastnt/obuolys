import { Suspense } from "react";
import { redirect } from "next/navigation";
import { NoticeToast } from "@/components/app/notice-toast";
import { Sidebar } from "@/components/app/sidebar";
import { LOGIN_PATH } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";

// Defence in depth: proxy.ts already redirects logged-out visitors, but the layout checks
// again on the server. Every Server Action also calls requireUser(), and RLS guards the data.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect(LOGIN_PATH);

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Sidebar />
      <main className="min-w-0 flex-1 p-6">{children}</main>
      {/* useSearchParams needs a Suspense boundary in production builds (Next.js 16). */}
      <Suspense>
        <NoticeToast />
      </Suspense>
    </div>
  );
}
