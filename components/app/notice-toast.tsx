"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

// Only these fixed texts can be shown: the address picks a key, never the text itself (no XSS).
const NOTICES: Record<string, { text: string; kind: "success" | "warning" }> = {
  "password-changed": { text: "Slaptažodis pakeistas.", kind: "success" },
  "password-changed-sessions-kept": {
    text: "Slaptažodis pakeistas, bet kituose įrenginiuose paskyra gali likti prijungta.",
    kind: "warning",
  },
};

// Shows a one-time message after a redirect such as /deals?notice=password-changed,
// then removes ?notice from the address so a reload does not show it again.
export function NoticeToast() {
  const key = useSearchParams().get("notice");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!key || !Object.hasOwn(NOTICES, key)) return;
    // The id stops a double toast when React runs the effect twice in development.
    const { text, kind } = NOTICES[key];
    toast[kind](text, { id: `notice-${key}` });
    router.replace(pathname);
  }, [key, pathname, router]);

  return null;
}
