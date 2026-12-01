import Link from "next/link";
import { notFound } from "next/navigation";
import { LogOut } from "lucide-react";
import { getSession } from "@/lib/supabase/server";
import { AdminSidebarNav } from "./sidebar";

export const metadata = { title: "Admin · AJAK·VOTE" };

// Plain work area: covers the photo background, own sidebar instead of the public nav/footer (hidden via RouteGate).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getSession();
  if (!profile?.is_admin) notFound();
  return (
    <div className="admin fixed inset-0 z-30 flex flex-col bg-background md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 border-b border-border bg-card p-4 md:w-60 md:border-b-0 md:border-r">
        <Link href="/admin" className="font-display text-lg font-extrabold">
          AJAK<span className="text-primary">·</span>VOTE <span className="text-sm font-semibold text-muted-foreground">Admin</span>
        </Link>
        <AdminSidebarNav />
        {/* a row on phones, a column at the bottom of the sidebar on desktop */}
        <div className="flex flex-wrap items-center gap-1 border-t border-border pt-3 text-sm md:mt-auto md:flex-col md:items-stretch md:pt-4">
          <span className="hidden px-3 text-muted-foreground md:block">Masuk sebagai {profile.name}</span>
          <Link href="/" className="rounded-lg px-3 py-2 font-semibold hover:bg-muted">Lihat situs</Link>
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold hover:bg-muted">
              <LogOut className="size-4" aria-hidden /> Keluar
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
