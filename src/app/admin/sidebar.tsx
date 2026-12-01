"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CreditCard, Package, Users } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Pembayaran", icon: CreditCard },
  { href: "/admin/event", label: "Event", icon: CalendarDays },
  { href: "/admin/kandidat", label: "Kandidat", icon: Users },
  { href: "/admin/produk", label: "Produk", icon: Package },
];

export function AdminSidebarNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Menu admin"
      className="flex gap-1 overflow-x-auto md:flex-col"
    >
      {LINKS.map((l) => {
        const active =
          l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold ${active ? "bg-foreground text-background" : "hover:bg-muted"}`}
          >
            <l.icon className="size-4" aria-hidden />
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
