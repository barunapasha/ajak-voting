import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EventShowcase } from "@/components/event-showcase";
import { HeroExpand } from "@/components/hero-expand";

export const revalidate = 0;

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  // strip PostgREST filter syntax (, ( ) %) so user input can't alter the query
  const q = ((await searchParams).q ?? "").replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
  const supabase = await createClient();
  let query = supabase.from("events").select("id,slug,title,organizer,location,ends_at,cover_url").order("ends_at", { ascending: false });
  if (q) query = query.or(`title.ilike.%${q}%,organizer.ilike.%${q}%,location.ilike.%${q}%`);
  const [{ data: events }, { data: totals }] = await Promise.all([query, supabase.from("candidate_totals").select("event_id,total")]);
  const rows = (id: string) => (totals ?? []).filter((t) => t.event_id === id);
  const now = Date.now();
  // open events first (closing soonest), finished ones after
  const showcase = (events ?? [])
    .map((e) => ({ ...e, total: rows(e.id).reduce((a, t) => a + t.total, 0), candidates: rows(e.id).length }))
    .sort((a, b) => {
      const ao = +new Date(a.ends_at) > now, bo = +new Date(b.ends_at) > now;
      return ao !== bo ? (ao ? -1 : 1) : ao ? +new Date(a.ends_at) - +new Date(b.ends_at) : +new Date(b.ends_at) - +new Date(a.ends_at);
    });

  return (
    <div className="space-y-14">
      <HeroExpand />

      <section id="event" aria-labelledby="event-title" className="scroll-mt-24 space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id="event-title" className="text-4xl font-extrabold md:text-5xl">Event voting</h2>
          <form role="search" action="/#event" className="flex w-full gap-2 md:w-96">
            <label htmlFor="q" className="sr-only">Cari event</label>
            <input id="q" name="q" type="search" defaultValue={q} placeholder="Cari nama event, penyelenggara, kota" className="zine-input" />
            <button className="zine-btn bg-foreground text-background">Cari</button>
          </form>
        </div>

        {q && (
          <p className="text-sm font-semibold" aria-live="polite">
            {showcase.length} event untuk “{q}”. <Link href="/#event" className="underline">Hapus pencarian</Link>
          </p>
        )}

        {showcase.length === 0 ? (
          <div className="zine-card p-10 text-center">
            <p className="text-lg font-bold">Belum ada event yang cocok.</p>
            <p className="mt-1 text-muted-foreground">Coba kata lain, misalnya nama kampus atau kota.</p>
          </div>
        ) : (
          <EventShowcase key={q} events={showcase} />
        )}
      </section>
    </div>
  );
}
