import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { LogOut, Ticket, Vote, Wallet } from "lucide-react";
import { DesktopNav } from "./desktop-nav";

export async function SiteNav() {
  const { user, balance } = await getSession();
  const links = [
    { href: "/voting", label: "Voting", icon: Vote },
    { href: "/paket", label: "Paket Suara", icon: Ticket },
    ...(user ? [{ href: "/wallet", label: "Dompet", icon: Wallet }] : []),
  ];
  return (
    <>
      {/* floating centered capsule; liquid glass works here because the photo background shows through it */}
      <header className="glass sticky top-3 z-40 mx-auto mt-3 w-fit max-w-[calc(100%-2rem)] rounded-full px-3 py-2">
        <div className="flex items-center gap-3">
          {/* on desktop the brand is GooeyNav's first item (active on the homepage); phones keep a plain logo */}
          <Link href="/" className="pl-2 font-display text-lg font-extrabold tracking-tight md:hidden">
            AJAK<span className="text-primary">·</span>VOTE
          </Link>
          <nav aria-label="Navigasi utama" className="hidden md:block">
            <DesktopNav
              links={[
                { href: "/", label: "AJAK·VOTE" },
                ...links.map(({ href, label }) => ({ href, label })),
              ]}
            />
          </nav>
          {user && (
            <Link href="/wallet" className="sticker bg-secondary" aria-label={`Saldo ${balance} suara`}>
              {balance} suara
            </Link>
          )}
        </div>
      </header>
      {/* account action is its own control in the top-right corner, apart from navigation */}
      <div className="fixed right-3 top-3 z-40 md:right-5">
        {user ? (
          <form action="/auth/signout" method="post">
            <button className="glass flex h-11 items-center gap-2 rounded-full px-3 text-sm font-bold hover:bg-white/80 md:px-4" aria-label="Keluar dari akun">
              <LogOut className="size-4" aria-hidden />
              <span className="hidden md:inline">Keluar</span>
            </button>
          </form>
        ) : (
          <Link href="/login" className="zine-btn h-11 rounded-full bg-primary px-4 text-sm text-primary-foreground">
            Masuk
          </Link>
        )}
      </div>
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
