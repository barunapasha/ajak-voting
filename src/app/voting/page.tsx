import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { num } from "@/lib/format";
import AnimatedContent from "@/components/reactbits/AnimatedContent";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import { cn } from "@/lib/utils";
import { accentFor, MUTED } from "@/lib/accent";

export const revalidate = 0;
export const metadata = { title: "Semua event voting · AJAK·VOTE" };

type Status = "semua" | "buka" | "selesai";
type Sort = "tutup" | "suara";
const STATUS: { id: Status; label: string; active: string }[] = [
  { id: "semua", label: "Semua", active: "bg-secondary" },
  { id: "buka", label: "Buka", active: "bg-mint" },
  { id: "selesai", label: "Selesai", active: "bg-pink" },
];

const SORT: { id: Sort; label: string }[] = [
  { id: "tutup", label: "Segera ditutup" },
  { id: "suara", label: "Suara terbanyak" },
];
const when = (d: string) =>
  new Date(d).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

export default async function VotingDirectory({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  // strip PostgREST filter syntax so user input can't alter the query
  const q = (sp.q ?? "")
    .replace(/[,()%*\\]/g, " ")
    .trim()
    .slice(0, 60);
  const status: Status =
    sp.status === "buka" || sp.status === "selesai" ? sp.status : "semua";
  const sort: Sort = sp.sort === "suara" ? "suara" : "tutup";
  // tabs/sort are links: state lives in the URL
  const href = (p: { q?: string; status?: Status; sort?: Sort }) => {
    const u = new URLSearchParams();
    const qq = p.q ?? q,
      s = p.status ?? status,
      o = p.sort ?? sort;
    if (qq) u.set("q", qq);
    if (s !== "semua") u.set("status", s);
    if (o !== "tutup") u.set("sort", o);
    return u.size ? `/voting?${u}` : "/voting";
  };

  const supabase = await createClient();
  let query = supabase
    .from("events")
    .select("id,slug,title,organizer,location,ends_at");
  if (q)
    query = query.or(
      `title.ilike.%${q}%,organizer.ilike.%${q}%,location.ilike.%${q}%`,
    );
  const [{ data: events }, { data: totals }, { data: cands }] =
    await Promise.all([
      query,
      supabase.from("candidate_totals").select("event_id,candidate_id,total"),
      supabase.from("candidates").select("id,name"),
    ]);
  const nameOf = new Map((cands ?? []).map((c) => [c.id, c.name]));
  const now = Date.now();

  const all = (events ?? []).map((e) => {
    const rows = (totals ?? []).filter((t) => t.event_id === e.id);
    const lead = rows.reduce<(typeof rows)[number] | null>(
      (best, r) => (!best || r.total > best.total ? r : best),
      null,
    );
    return {
      ...e,
      open: +new Date(e.ends_at) > now,
      total: rows.reduce((a, r) => a + r.total, 0),
      candidates: rows.length,
      leader:
        lead && lead.total > 0
          ? rows.filter((r) => r.total === lead.total).length > 1
            ? "Hasil imbang"
            : nameOf.get(lead.candidate_id)
          : null,
    };
  });
  const openCount = all.filter((e) => e.open).length;
  const votesSent = all.reduce((a, e) => a + e.total, 0);
  const list = all
    .filter((e) =>
      status === "buka" ? e.open : status === "selesai" ? !e.open : true,
    )
    .sort((a, b) => {
      if (sort === "suara") return b.total - a.total;
      if (a.open !== b.open) return a.open ? -1 : 1;
      return a.open
        ? +new Date(a.ends_at) - +new Date(b.ends_at)
        : +new Date(b.ends_at) - +new Date(a.ends_at);
    });

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold md:text-5xl">
            Semua event voting
          </h1>
          <p className="mt-2 font-semibold">
            {openCount} event sedang buka · {num(votesSent)} suara sudah
            dikirim.
          </p>
        </div>
        <form
          role="search"
          action="/voting"
          className="flex w-full gap-2 md:w-96"
        >
          {status !== "semua" && (
            <input type="hidden" name="status" value={status} />
          )}
          {sort !== "tutup" && <input type="hidden" name="sort" value={sort} />}
          <label htmlFor="q" className="sr-only">
            Cari event
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Cari nama event, penyelenggara, kota"
            className="zine-input"
          />
          <button className="zine-btn bg-foreground text-background">
            Cari
          </button>
        </form>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Filter status" className="flex gap-2">
          {STATUS.map((s) => (
            <Link
              key={s.id}
              href={href({ status: s.id })}
              aria-current={status === s.id ? "page" : undefined}
              className={`sticker min-h-10 px-4 text-sm ${status === s.id ? s.active : "bg-card"}`}
            >
              {s.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Urutkan" className="flex items-center gap-3 text-sm">
          <span className="font-semibold">Urutkan:</span>
          {SORT.map((o) => (
            <Link
              key={o.id}
              href={href({ sort: o.id })}
              aria-current={sort === o.id ? "true" : undefined}
              className={`font-bold ${sort === o.id ? "underline decoration-2" : "text-foreground/70 hover:text-foreground"}`}
            >
              {o.label}
            </Link>
          ))}
        </nav>
      </div>

      {q && (
        <p className="text-sm font-semibold" aria-live="polite">
          {list.length} event untuk “{q}”.{" "}
          <Link href={href({ q: "" })} className="underline">
            Hapus pencarian
          </Link>
        </p>
      )}

      {list.length === 0 ? (
        <div className="zine-card p-10 text-center">
          <p className="text-lg font-bold">Belum ada event yang cocok.</p>
          <p className="mt-1 text-muted-foreground">
            Coba kata lain atau pilih tab lain.
          </p>
        </div>
      ) : (
        <AnimatedContent
          key={`${status}-${sort}-${q}`}
          stagger={0.05}
          distance={24}
          duration={0.5}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {list.map((e) => {
            const a = e.open ? accentFor(e.slug) : MUTED;
            return (
              <Link
                key={e.id}
                href={`/voting/${e.slug}`}
                className="group block rounded-3xl focus-visible:outline-offset-4"
              >
                <SpotlightCard
                  theme="light"
                  spotlightColor={a.glow}
                  intensity={0.9}
                  borderGlow={1}
                  className={cn(
                    "zine-card flex h-full flex-col !p-0 transition-[translate,scale] duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                    "md:group-hover:-translate-y-1.5 md:group-hover:scale-[1.01] motion-reduce:translate-none motion-reduce:scale-100",
                  )}
                  style={
                    {
                      "--spotlight-card-surface": "rgb(255 253 248 / 0.6)",
                      "--spotlight-card-border": "rgb(255 255 255 / 0.7)",
                      "--spotlight-card-shadow":
                        "0 6px 14px rgb(20 20 20 / 0.14)",
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="flex items-center justify-between gap-2 px-5 py-3"
                    style={{ background: a.bg, color: a.ink }}
                  >
                    {/* own ink: the band may set white text and the sticker is white */}
                    <span
                      className={`sticker text-foreground ${e.open ? "bg-card" : "bg-muted"}`}
                    >
                      {e.open && (
                        <span
                          className="size-2 rounded-full bg-success"
                          aria-hidden
                        />
                      )}
                      {e.open ? "Buka" : "Selesai"}
                    </span>
                    <span className="truncate text-sm font-bold">
                      {e.organizer}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <h2
                      className="line-clamp-2 min-h-[2.5em] text-xl font-extrabold leading-[1.25] group-hover:underline"
                      title={e.title}
                    >
                      {e.title}
                    </h2>
                    <p className="text-sm font-semibold">
                      {num(e.total)} suara · {e.candidates} kandidat ·{" "}
                      {e.location}
                    </p>
                    <p className="mt-auto border-t-2 border-dashed border-foreground/20 pt-3 text-sm font-bold">
                      {e.open
                        ? `Tutup ${when(e.ends_at)} WIB`
                        : e.leader === "Hasil imbang"
                          ? "Hasil imbang"
                          : e.leader
                            ? `Juara: ${e.leader}`
                            : "Selesai tanpa suara"}
                    </p>
                  </div>
                </SpotlightCard>
              </Link>
            );
          })}
        </AnimatedContent>
      )}
    </div>
  );
}
