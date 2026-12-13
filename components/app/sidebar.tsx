"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Handshake, ListTodo, LogOut, Users } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/contacts", label: "Kontaktai", icon: Users },
  { href: "/companies", label: "Įmonės", icon: Building2 },
  { href: "/deals", label: "Sandoriai", icon: Handshake },
  { href: "/tasks", label: "Užduotys", icon: ListTodo },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 border-b p-4 md:w-56 md:border-r md:border-b-0">
      <Link href="/deals" className="px-2 text-lg font-semibold tracking-tight">
        Mini CRM
      </Link>
      <nav aria-label="Pagrindinis meniu" className="flex flex-1 flex-row gap-1 md:flex-col">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                active && "bg-muted font-medium text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
      <form action={signOut}>
        <Button type="submit" variant="outline" className="w-full justify-start">
          <LogOut aria-hidden />
          Atsijungti
        </Button>
      </form>
    </aside>
  );
}
