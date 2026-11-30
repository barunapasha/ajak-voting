import { notFound } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { Arena } from "@/components/arena/arena";
import { Countdown } from "@/components/arena/countdown";
import { ArrowLeft } from "lucide-react";

export const revalidate = 0;

export default async function VotingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, user, balance } = await getSession();
  const { data: event } = await supabase.from("events").select("*").eq("slug", slug).maybeSingle();
  if (!event) notFound();

  const [{ data: candidates }, { data: totals }, { data: feed }, { data: top }, { data: recent }] = await Promise.all([
    supabase.from("candidates").select("id,number,name,tagline").eq("event_id", event.id).order("number"),
    supabase.from("candidate_totals").select("candidate_id,total").eq("event_id", event.id),
    supabase.from("vote_feed").select("id,candidate_id,amount,message,supporter").eq("event_id", event.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("top_supporters").select("supporter,total").eq("event_id", event.id).order("total", { ascending: false }).limit(5),
    supabase.from("vote_feed").select("candidate_id,supporter").eq("event_id", event.id).order("created_at", { ascending: false }).limit(300),
  ]);

  const supportersByCandidate: Record<string, string[]> = {};
  for (const v of recent ?? []) {
    const list = (supportersByCandidate[v.candidate_id] ??= []);
    if (!list.includes(v.supporter)) list.push(v.supporter);
  }
  const now = new Date();
  const open = now >= new Date(event.starts_at) && now <= new Date(event.ends_at);

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"><ArrowLeft className="size-4" /> Semua event</Link>
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold md:text-5xl">{event.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-muted-foreground">
            <span className={`sticker ${open ? "bg-mint" : "bg-muted"} text-foreground`}>
              {open && <span className="size-2 rounded-full bg-success" />}
              {open ? "Voting dibuka" : "Voting ditutup"}
            </span>
            {event.organizer} · {event.location}
          </p>
        </div>
        <Countdown endsAt={event.ends_at} />
      </header>
      <Arena
        eventId={event.id}
        open={open}
        signedIn={!!user}
        balance={balance}
        candidates={candidates ?? []}
        totals={Object.fromEntries((totals ?? []).map((t) => [t.candidate_id, t.total]))}
        feed={feed ?? []}
        top={top ?? []}
        supportersByCandidate={supportersByCandidate}
      />
    </div>
  );
}
