"use client";

import {
  Building2,
  FileText,
  Home,
  LayoutDashboard,
  Settings,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { AppRole } from "@/features/auth/permissions";

type NavItem = { href: string; label: string; icon: typeof Home };

export function AppNav({ role }: { role: AppRole | null }) {
  const pathname = usePathname();

  // Tenant-specific bottom tabs
  if (role === "tenant") {
    const tenantItems: NavItem[] = [
      { href: "/tenant", label: "Home", icon: Home },
      { href: "/tenant/payments", label: "Payments", icon: Wallet },
      { href: "/tenant/documents", label: "Docs", icon: FileText },
      { href: "/settings/profile", label: "Profile", icon: Settings },
    ];

    return (
      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {tenantItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs ${
                active ? "text-brand-primary" : "text-muted-foreground"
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

  // Landlord/Caretaker/Superadmin bottom tabs
  const items: NavItem[] = [
    { href: "/dashboard", label: "Home", icon: LayoutDashboard },
    { href: "/buildings", label: "Buildings", icon: Building2 },
    { href: "/tenants", label: "Tenants", icon: Users },
    { href: "/payments", label: "Payments", icon: Wallet },
    { href: "/reports", label: "Reports", icon: FileText },
  ];

  if (role === "super_admin") {
    items.push({ href: "/admin", label: "Admin", icon: Shield });
  }

  // Show max 5 items on mobile
  const displayItems = items.slice(0, 5);

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {displayItems.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs ${
              active ? "text-brand-primary" : "text-muted-foreground"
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
