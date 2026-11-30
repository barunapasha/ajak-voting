import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { Home, Ticket, Wallet } from "lucide-react";

export async function SiteNav() {
  const { user, balance } = await getSession();
  const links = [
    { href: "/", label: "Voting", icon: Home },
    { href: "/paket", label: "Paket Suara", icon: Ticket },
    ...(user ? [{ href: "/wallet", label: "Dompet", icon: Wallet }] : []),
  ];
  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-foreground bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link href="/" className="font-display text-xl font-extrabold tracking-tight">
            AJAK<span className="text-primary">·</span>VOTE
          </Link>
          <nav className="ml-6 hidden gap-1 md:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-muted">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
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
              <Link href="/login" className="zine-btn bg-primary text-primary-foreground">
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>
      {/* mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t-2 border-foreground bg-card md:hidden">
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
