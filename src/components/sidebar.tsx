"use client";

import Image from "next/image";
import {
  BarChart3,
  Building2,
  CreditCard,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { logout } from "@/features/auth/actions";
import type { AppRole } from "@/features/auth/permissions";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
  roles: AppRole[];
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/buildings",
    label: "Buildings",
    icon: Building2,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/units",
    label: "Units",
    icon: Home,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/tenants",
    label: "Tenants",
    icon: Users,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/payments",
    label: "Payments",
    icon: Wallet,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/reports",
    label: "Reports",
    icon: FileText,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/reports/yearly",
    label: "Yearly Report",
    icon: BarChart3,
    roles: ["super_admin", "landlord"],
  },
  {
    href: "/expenses",
    label: "Expenses",
    icon: Wallet,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/maintenance",
    label: "Maintenance",
    icon: Settings,
    roles: ["super_admin", "landlord", "caretaker"],
  },
  {
    href: "/rent-increases",
    label: "Rent Increases",
    icon: TrendingUp,
    roles: ["super_admin", "landlord"],
  },
  {
    href: "/bulk",
    label: "Bulk Import",
    icon: CreditCard,
    roles: ["super_admin", "landlord"],
  },
  {
    href: "/admin",
    label: "Admin",
    icon: Shield,
    roles: ["super_admin"],
  },
  {
    href: "/settings/billing",
    label: "Billing",
    icon: CreditCard,
    roles: ["super_admin", "landlord"],
  },
  {
    href: "/settings/sms",
    label: "SMS Settings",
    icon: Settings,
    roles: ["super_admin", "landlord"],
  },
];

// Tenant-specific navigation
const TENANT_NAV_ITEMS: NavItem[] = [
  {
    href: "/tenant",
    label: "My Home",
    icon: Home,
    roles: ["tenant"],
  },
  {
    href: "/tenant/payments",
    label: "Payments",
    icon: Wallet,
    roles: ["tenant"],
  },
  {
    href: "/tenant/documents",
    label: "Documents",
    icon: FileText,
    roles: ["tenant"],
  },
  {
    href: "/settings/profile",
    label: "Profile",
    icon: Settings,
    roles: ["tenant"],
  },
];

export function Sidebar({ role, email }: { role: AppRole | null; email: string }) {
  const pathname = usePathname();

  const items = role === "tenant" ? TENANT_NAV_ITEMS : NAV_ITEMS;
  const filteredItems = items.filter((item) => item.roles.includes(role as AppRole));

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r bg-white lg:flex">
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image
            src="/icons/rentledger-logo.png"
            alt="RentLedger"
            width={32}
            height={32}
            className="h-8 w-8"
          />
          <span className="text-lg font-semibold text-brand-primary">RentLedger</span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Sidebar navigation">
        <ul className="space-y-1">
          {filteredItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    active ? "bg-brand-primary text-white" : "text-brand-text hover:bg-muted"
                  }`}
                >
                  <Icon aria-hidden="true" className="h-5 w-5 flex-shrink-0" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary text-xs font-medium text-white">
            {email.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 truncate text-sm">
            <div className="font-medium">{email}</div>
            <div className="text-xs text-muted-foreground capitalize">
              {role?.replace("_", " ")}
            </div>
          </div>
        </div>
        <form action={logout}>
          <Button type="submit" variant="ghost" size="sm" className="w-full justify-start gap-2">
            <LogOut aria-hidden="true" className="h-4 w-4" />
            Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}
