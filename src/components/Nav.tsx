"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  MapPin,
  Boxes,
  Truck,
  ClipboardList,
  PackageCheck,
  ShoppingCart,
  Users,
  ScanLine,
} from "lucide-react";
import type { UserRole } from "@/lib/types";
import { hasRole } from "@/lib/types";

const items: { href: string; label: string; icon: any; min: UserRole }[] = [
  { href: "/dashboard", label: "Dashbord", icon: LayoutDashboard, min: "viewer" },
  { href: "/products", label: "Produkter", icon: Package, min: "viewer" },
  { href: "/locations", label: "Lokasjoner", icon: MapPin, min: "viewer" },
  { href: "/inventory", label: "Beholdning", icon: Boxes, min: "viewer" },
  { href: "/scan", label: "Skann", icon: ScanLine, min: "viewer" },
  { href: "/suppliers", label: "Leverandører", icon: Truck, min: "viewer" },
  { href: "/purchase-orders", label: "Innkjøp", icon: ClipboardList, min: "viewer" },
  { href: "/receiving", label: "Varemottak", icon: PackageCheck, min: "operator" },
  { href: "/orders", label: "Ordrer", icon: ShoppingCart, min: "viewer" },
  { href: "/users", label: "Brukere", icon: Users, min: "admin" },
];

export default function Nav({ role }: { role: UserRole }) {
  const pathname = usePathname();

  return (
    <nav className="space-y-0.5">
      {items
        .filter((i) => hasRole(role, i.min))
        .map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition ${
                active ? "bg-brand-50 font-medium text-brand-700" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
    </nav>
  );
}
