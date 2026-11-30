import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { Home, Ticket, Wallet } from "lucide-react";
import { DesktopNav } from "./desktop-nav";

export async function SiteNav() {
  const { user, balance } = await getSession();
  const links = [
    { href: "/", label: "Voting", icon: Home },
    { href: "/paket", label: "Paket Suara", icon: Ticket },
    ...(user ? [{ href: "/wallet", label: "Dompet", icon: Wallet }] : []),
  ];
  return (
    <>
      {/* floating centered capsule; liquid glass works here because the photo background shows through it */}
      <header className="glass sticky top-3 z-40 mx-auto mt-3 w-fit max-w-[calc(100%-2rem)] rounded-full px-3 py-2">
        <div className="flex items-center gap-3">
          <Link href="/" className="pl-2 font-display text-lg font-extrabold tracking-tight">
            AJAK<span className="text-primary">·</span>VOTE
          </Link>
          <nav aria-label="Navigasi utama" className="hidden md:block">
            <DesktopNav links={links.map(({ href, label }) => ({ href, label }))} />
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link href="/wallet" className="sticker bg-secondary" aria-label={`Saldo ${balance} suara`}>
                  {balance} suara
                </Link>
                <form action="/auth/signout" method="post" className="hidden md:block">
                  <button className="text-sm font-semibold text-muted-foreground hover:text-foreground">Keluar</button>
                </form>
              </>
            ) : (
              <Link href="/login" className="zine-btn min-h-9 rounded-full bg-primary px-4 text-sm text-primary-foreground shadow-none">
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>
      {/* mobile bottom tab bar */}
      <nav aria-label="Navigasi" className="glass fixed inset-x-3 bottom-3 z-40 flex rounded-2xl md:hidden">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold">
            <l.icon className="size-5" />
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
