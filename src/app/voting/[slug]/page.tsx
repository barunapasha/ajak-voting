import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient, getSession } from "@/lib/supabase/server";
import { Arena } from "@/components/arena/arena";
import { Countdown } from "@/components/arena/countdown";
import { accentFor, MUTED } from "@/lib/accent";
import { ArrowLeft } from "lucide-react";

export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: e } = await supabase
    .from("events")
    .select("title,organizer")
    .eq("slug", slug)
    .maybeSingle();
  if (!e) return {};
  const title = `${e.title} · AJAK·VOTE`;
  const description = `Dukung kandidat favoritmu di ${e.title}${e.organizer ? ` (${e.organizer})` : ""}.`;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function VotingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { supabase, user, balance } = await getSession();
  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!event) notFound();

  const [
    { data: candidates },
    { data: totals },
    { data: feed },
    { data: top },
    { data: recent },
  ] = await Promise.all([
    supabase
      .from("candidates")
      .select("id,number,name,tagline")
      .eq("event_id", event.id)
      .order("number"),
    supabase
      .from("candidate_totals")
      .select("candidate_id,total")
      .eq("event_id", event.id),
    supabase
      .from("vote_feed")
      .select("id,candidate_id,amount,message,supporter")
      .eq("event_id", event.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("top_supporters")
      .select("supporter,total")
      .eq("event_id", event.id)
      .order("total", { ascending: false })
      .limit(5),
    supabase
      .from("vote_feed")
      .select("candidate_id,supporter")
      .eq("event_id", event.id)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const supportersByCandidate: Record<string, string[]> = {};
  for (const v of recent ?? []) {
    const list = (supportersByCandidate[v.candidate_id] ??= []);
    if (!list.includes(v.supporter)) list.push(v.supporter);
  }
  const now = new Date();
  const open =
    now >= new Date(event.starts_at) && now <= new Date(event.ends_at);
  const finished = now > new Date(event.ends_at);
  // same colour as the event's /voting card; muted once finished
  const a = finished ? MUTED : accentFor(event.slug);

  return (
    <div className="space-y-6">
      <Link
        href="/voting"
        className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
      >
        <ArrowLeft className="size-4" /> Semua event
      </Link>
      <header className="zine-card overflow-hidden">
        <div
          className="flex flex-wrap items-center gap-2 px-5 py-3 font-semibold md:px-8"
          style={{ background: a.bg, color: a.ink }}
        >
          <span className={`sticker ${open ? "bg-card" : "bg-muted"}`}>
            {open && (
              <span className="size-2 rounded-full bg-success" aria-hidden />
            )}
            {open ? "Voting dibuka" : finished ? "Selesai" : "Belum dibuka"}
          </span>
          {event.organizer} · {event.location}
        </div>
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-end md:justify-between md:p-8">
          <div className="flex items-center gap-5">
            {event.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded cover from Supabase storage
              <img
                src={event.cover_url}
                alt=""
                className="hidden h-24 w-20 shrink-0 rounded-xl border-2 border-foreground object-cover md:block"
              />
            )}
            <h1 className="text-4xl font-extrabold md:text-5xl">
              {event.title}
            </h1>
          </div>
          {finished ? (
            <p className="font-semibold">
              Ditutup{" "}
              {new Date(event.ends_at).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Jakarta",
              })}{" "}
              WIB
            </p>
          ) : (
            <Countdown endsAt={event.ends_at} />
          )}
        </div>
      </header>
      <Arena
        eventId={event.id}
        eventTitle={event.title}
        slug={event.slug}
        open={open}
        finished={finished}
        signedIn={!!user}
        balance={balance}
        candidates={candidates ?? []}
        totals={Object.fromEntries(
          (totals ?? []).map((t) => [t.candidate_id, t.total]),
        )}
        feed={feed ?? []}
        top={top ?? []}
        supportersByCandidate={supportersByCandidate}
      />
    </div>
  );
}
