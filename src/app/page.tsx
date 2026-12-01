import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { num } from "@/lib/format";
import { EventShowcase } from "@/components/event-showcase";
import { HeroExpand } from "@/components/hero-expand";

export const revalidate = 0;

export default async function Home() {
  const { supabase, user } = await getSession();
  const nowIso = new Date().toISOString();
  // open events only, closing soonest first; the full archive is /voting
  const [{ data: events }, { data: totals }] = await Promise.all([
    supabase
      .from("events")
      .select("id,slug,title,organizer,location,ends_at,cover_url")
      .gt("ends_at", nowIso)
      .order("ends_at"),
    supabase.from("candidate_totals").select("event_id,total"),
  ]);
  const rows = (id: string) => (totals ?? []).filter((t) => t.event_id === id);
  const showcase = (events ?? []).map((e) => ({
    ...e,
    total: rows(e.id).reduce((a, t) => a + t.total, 0),
    candidates: rows(e.id).length,
  }));
  const openCount = showcase.length;
  const votesSent = (totals ?? []).reduce((a, t) => a + t.total, 0);

  return (
    <HeroExpand>
      <div aria-labelledby="event-title" className="space-y-3">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              id="event-title"
              className="text-4xl font-extrabold md:text-5xl"
            >
              Event voting
            </h2>
            <p className="mt-2 font-semibold">
              {openCount} event sedang buka · {num(votesSent)} suara sudah
              dikirim. Pilih event, lalu kirim dukunganmu.
            </p>
          </div>
          <div className="flex flex-col gap-2 md:items-end">
            <div className="flex flex-wrap gap-2 md:justify-end">
              <Link
                href="/paket"
                className="zine-btn bg-primary text-primary-foreground"
              >
                Beli paket suara
              </Link>
              <Link
                href={user ? "/wallet" : "/login"}
                className="zine-btn bg-card"
              >
                {user ? "Cek dompet suara" : "Masuk, dapat 10 suara"}
              </Link>
            </div>
            <Link
              href="/voting"
              className="text-sm font-bold underline underline-offset-4"
            >
              Lihat semua event, termasuk yang selesai
            </Link>
          </div>
        </div>

        {showcase.length === 0 ? (
          <div className="zine-card p-10 text-center">
            <p className="text-lg font-bold">
              Belum ada event yang sedang buka.
            </p>
            <p className="mt-1 text-muted-foreground">
              Lihat hasil event sebelumnya di{" "}
              <Link
                href="/voting?status=selesai"
                className="font-bold underline"
              >
                daftar event
              </Link>
              .
            </p>
          </div>
        ) : (
          <EventShowcase events={showcase} />
        )}
      </div>
    </HeroExpand>
  );
}
