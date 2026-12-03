"use client";

import { FileText, Home, Shield, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { AppRole } from "@/features/auth/permissions";

type NavItem = { href: string; label: string; icon: typeof Home };

export function AppNav({ role }: { role: AppRole | null }) {
  const pathname = usePathname();

  const items: NavItem[] = [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/tenants", label: "Tenants", icon: Users },
    { href: "/payments/new", label: "Payments", icon: Wallet },
    { href: "/reports", label: "Reports", icon: FileText },
  ];
  if (role === "super_admin") {
    items.push({ href: "/admin", label: "Admin", icon: Shield });
  }

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t bg-white pb-[env(safe-area-inset-bottom)]"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs ${
              active ? "text-zinc-900" : "text-zinc-500"
            }`}
          >
            <Icon aria-hidden="true" className="h-5 w-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
