"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, LayoutGroup } from "framer-motion";
import NumberFlow from "@number-flow/react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Marquee } from "@/components/ui/marquee";
import { AvatarCircles } from "@/components/ui/avatar-circles";
import { initialsAvatar } from "@/lib/initials-avatar";
import { num } from "@/lib/format";
import { firstError, voteSchema } from "@/lib/schemas";
import { Podium } from "./podium";
import AnimatedContent from "@/components/reactbits/AnimatedContent";
import { Eye, Share2 } from "lucide-react";

export type Candidate = {
  id: string;
  number: number;
  name: string;
  tagline: string | null;
};
export type Ranked = Candidate & { total: number };
type Feed = {
  id: string;
  candidate_id: string;
  amount: number;
  message: string | null;
  supporter: string;
};
type Top = { supporter: string; total: number };

export function Arena(props: {
  eventId: string;
  eventTitle: string;
  slug: string;
  open: boolean;
  finished: boolean;
  signedIn: boolean;
  balance: number;
  candidates: Candidate[];
  totals: Record<string, number>;
  feed: Feed[];
  top: Top[];
  supportersByCandidate: Record<string, string[]>;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<Candidate | null>(null);
  // optimistic bump so the board moves the instant a vote succeeds; dropped once fresh server totals arrive
  const [bump, setBump] = useState<{ id: string; n: number } | null>(null);
  useEffect(() => setBump(null), [props.totals]);
  const balance = props.balance - (bump?.n ?? 0);

  useEffect(() => {
    const supabase = createClient();
    const ch = supabase
      .channel(`votes-${props.eventId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "votes",
          filter: `event_id=eq.${props.eventId}`,
        },
        () => router.refresh(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [props.eventId, router]);

  // each open tab joins presence under a random key; viewers = keys present
  const [viewers, setViewers] = useState(1);
  useEffect(() => {
    if (props.finished) return;
    const supabase = createClient();
    const ch = supabase.channel(`presence-${props.eventId}`, {
      config: { presence: { key: crypto.randomUUID() } },
    });
    ch.on("presence", { event: "sync" }, () =>
      setViewers(Math.max(1, Object.keys(ch.presenceState()).length)),
    ).subscribe((s) => {
      if (s === "SUBSCRIBED") void ch.track({ at: Date.now() });
    });
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [props.eventId, props.finished]);

  // share sheet on phones, copy-link fallback on desktop
  async function share(c?: Candidate) {
    const url = `${location.origin}/voting/${props.slug}`;
    const text = c
      ? `Dukung ${c.name} di ${props.eventTitle} lewat AJAK·VOTE`
      : `Hasil ${props.eventTitle} di AJAK·VOTE`;
    if (navigator.share)
      return navigator
        .share({ title: props.eventTitle, text, url })
        .catch(() => {});
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast.success("Tautan disalin. Tinggal tempel di WhatsApp atau IG.");
  }

  const ranked: Ranked[] = useMemo(
    () =>
      props.candidates
        .map((c) => ({
          ...c,
          total: (props.totals[c.id] ?? 0) + (bump?.id === c.id ? bump.n : 0),
        }))
        .sort((a, b) => b.total - a.total || a.number - b.number),
    [props.candidates, props.totals, bump],
  );
  const grand = ranked.reduce((a, c) => a + c.total, 0);
  const supporterCount = new Set(
    Object.values(props.supportersByCandidate).flat(),
  ).size;
  const topTied =
    ranked[0]?.total > 0
      ? ranked.filter((c) => c.total === ranked[0].total)
      : [];
  const nameOf = (id: string) =>
    props.candidates.find((c) => c.id === id)?.name ?? "";

  return (
    <div className="space-y-8">
      {props.feed.length > 0 && (
        <div
          className="-mx-4 border-y-2 border-foreground bg-secondary py-2"
          aria-label="Dukungan terbaru"
        >
          <Marquee pauseOnHover className="[--duration:40s] [--gap:2rem]">
            {props.feed.map((f) => (
              <span key={f.id} className="whitespace-nowrap text-sm">
                <b>{f.supporter}</b> mendukung <b>{nameOf(f.candidate_id)}</b> ·{" "}
                {num(f.amount)} suara
                {f.message && (
                  <i className="text-foreground/70"> “{f.message}”</i>
                )}
              </span>
            ))}
          </Marquee>
        </div>
      )}

      {props.finished && (
        <section aria-labelledby="hasil" className="zine-card overflow-hidden">
          <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-8">
            <div>
              <h2 id="hasil" className="text-2xl font-extrabold md:text-3xl">
                Hasil akhir
              </h2>
              {topTied.length > 1 ? (
                // shared top score is a tie, not a winner
                <p className="mt-2 text-lg">
                  <b>Hasil imbang</b> antara{" "}
                  {topTied.map((c) => c.name).join(", ")} (
                  {num(topTied[0].total)} suara masing-masing) · total{" "}
                  {num(grand)} suara · {num(supporterCount)} pendukung.
                </p>
              ) : ranked[0] && ranked[0].total > 0 ? (
                <p className="mt-2 text-lg">
                  <b>Juara: {ranked[0].name}</b> dengan {num(ranked[0].total)}{" "}
                  suara dari total {num(grand)} suara · {num(supporterCount)}{" "}
                  pendukung.
                </p>
              ) : (
                <p className="mt-2 text-lg">Event ini selesai tanpa suara.</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => share()}
              className="zine-btn shrink-0 bg-card"
            >
              <Share2 className="size-4" aria-hidden /> Bagikan hasil
            </button>
          </div>
        </section>
      )}

      <section className="zine-card p-5 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold">
            {props.finished ? "Podium akhir" : "Podium sementara"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {props.finished ? (
              <span className="sticker bg-muted">
                Final · {num(grand)} suara
              </span>
            ) : (
              <>
                <span className="sticker bg-card" aria-live="polite">
                  <Eye className="size-3.5" aria-hidden /> {num(viewers)}{" "}
                  menonton
                </span>
                <span className="sticker bg-mint">
                  <span
                    className="size-2 rounded-full bg-success"
                    aria-hidden
                  />{" "}
                  Live · <NumberFlow value={grand} /> suara
                </span>
              </>
            )}
          </div>
        </div>
        <Podium ranked={ranked} />
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="kandidat" className="space-y-3">
          <h2 id="kandidat" className="text-2xl font-extrabold">
            Kandidat
          </h2>
          {/* GSAP animates the wrapper, framer the inner article: they must not share a transform */}
          <AnimatedContent
            stagger={0.08}
            distance={36}
            duration={0.6}
            blur={6}
            className="space-y-3"
          >
            <LayoutGroup>
              {ranked.map((c, i) => {
                const pct = grand ? Math.round((c.total / grand) * 100) : 0;
                const sup = props.supportersByCandidate[c.id] ?? [];
                return (
                  <div key={c.id}>
                    <motion.article
                      layout
                      transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
                      className="zine-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4 sm:w-1/2">
                        <span className="w-9 font-display text-2xl font-extrabold tabular-nums text-muted-foreground">
                          #{i + 1}
                        </span>
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border-2 border-foreground bg-secondary font-display text-xl font-extrabold">
                          {String(c.number).padStart(2, "0")}
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-extrabold">
                            {c.name}
                          </h3>
                          {c.tagline && (
                            <p className="truncate text-sm italic text-muted-foreground">
                              “{c.tagline}”
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="flex justify-between text-sm font-bold">
                          <span>
                            <NumberFlow value={c.total} /> suara
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full border-2 border-foreground bg-muted">
                          <motion.div
                            className="h-full bg-primary"
                            initial={false}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
                          />
                        </div>
                        {sup.length > 0 && (
                          <AvatarCircles
                            numPeople={Math.max(0, sup.length - 4)}
                            avatarUrls={sup
                              .slice(0, 4)
                              .map((n) => ({
                                imageUrl: initialsAvatar(n),
                                profileUrl: "#",
                              }))}
                          />
                        )}
                      </div>
                      <div className="flex gap-2 sm:shrink-0">
                        {props.finished ? (
                          <span className="sticker min-h-11 flex-1 justify-center bg-muted px-4 text-sm sm:w-36">
                            Voting ditutup
                          </span>
                        ) : (
                          <button
                            disabled={!props.open}
                            onClick={() => setTarget(c)}
                            className="zine-btn flex-1 bg-primary text-primary-foreground sm:w-36"
                          >
                            Beri suara
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => share(c)}
                          className="zine-btn bg-card px-3"
                          aria-label={`Bagikan dukungan untuk ${c.name}`}
                        >
                          <Share2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </motion.article>
                  </div>
                );
              })}
            </LayoutGroup>
          </AnimatedContent>
        </section>

        <aside className="space-y-4">
          <div className="zine-card p-5">
            <h2 className="text-lg font-extrabold">Top pendukung</h2>
            <ol className="mt-3 space-y-2">
              {props.top.length === 0 && (
                <li className="text-sm text-muted-foreground">
                  Belum ada. Jadi yang pertama!
                </li>
              )}
              {props.top.map((t, i) => (
                <li
                  key={t.supporter + i}
                  className="flex items-center gap-3 text-sm"
                >
                  <span className="w-5 font-extrabold">{i + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={initialsAvatar(t.supporter)}
                    alt=""
                    className="size-7 rounded-full border-2 border-foreground"
                  />
                  <span className="flex-1 truncate font-semibold">
                    {t.supporter}
                  </span>
                  <span className="font-bold">{num(t.total)}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="zine-card bg-secondary p-5">
            <p className="font-extrabold">
              Saldo suaramu: {props.signedIn ? num(balance) : "—"}
            </p>
            <p className="mt-1 text-sm">
              Tambah suara lewat paket atau belanja produk.
            </p>
            <Link href="/paket" className="zine-btn mt-3 w-full bg-card">
              Beli suara
            </Link>
          </div>
        </aside>
      </div>

      {target && (
        <VoteDialog
          candidate={target}
          balance={balance}
          signedIn={props.signedIn}
          onClose={() => setTarget(null)}
          onDone={(n) => {
            setBump({ id: target.id, n });
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function VoteDialog({
  candidate,
  balance,
  signedIn,
  onClose,
  onDone,
}: {
  candidate: Candidate;
  balance: number;
  signedIn: boolean;
  onClose: () => void;
  onDone: (n: number) => void;
}) {
  const [amount, setAmount] = useState(1);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !boxRef.current) return;
      // keep Tab inside the dialog
      const items = [
        ...boxRef.current.querySelectorAll<HTMLElement>(
          "a[href],button:not([disabled]),input",
        ),
      ];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus(); // return focus to the button that opened it
    };
  }, [onClose]);

  function send() {
    const v = voteSchema(balance).safeParse({ amount, message });
    if (!v.success) return toast.error(firstError(v));
    setBusy(true);
    const p = (async () => {
      const { error } = await createClient().rpc("cast_vote", {
        p_candidate: candidate.id,
        p_amount: v.data.amount,
        p_message: v.data.message,
      });
      if (error) throw error;
    })();
    toast.promise(p, {
      loading: "Mengirim suara…",
      success: () => {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.7 },
          colors: ["#ff4d2e", "#ffd23f", "#2f6bff", "#7ee0b5", "#ff8fc7"],
          disableForReducedMotion: true,
        });
        onDone(amount);
        onClose();
        return `${amount} suara terkirim untuk ${candidate.name}!`;
      },
      error: (e: Error) =>
        e.message.includes("saldo") ? "Saldo suara tidak cukup." : e.message,
    });
    p.then(
      () => setBusy(false),
      () => setBusy(false),
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vote-title"
        className="zine-card w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="vote-title" className="text-2xl font-extrabold">
          Dukung {candidate.name}
        </h2>
        {!signedIn ? (
          <>
            <p className="mt-2 text-muted-foreground">
              Masuk dulu untuk memberi suara. Akun baru dapat 10 suara gratis.
            </p>
            <Link
              href={`/login?next=${encodeURIComponent(window.location.pathname)}`}
              className="zine-btn mt-5 w-full bg-primary text-primary-foreground"
            >
              Masuk / Daftar
            </Link>
          </>
        ) : balance < 1 ? (
          <>
            <p className="mt-2 text-muted-foreground">
              Saldo suaramu habis. Beli paket atau belanja produk untuk dapat
              suara.
            </p>
            <Link
              href="/paket"
              className="zine-btn mt-5 w-full bg-primary text-primary-foreground"
            >
              Beli suara
            </Link>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Saldo: {num(balance)} suara
            </p>
            <p className="mt-5 text-sm font-bold">Jumlah suara</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 5, 10, 50]
                .filter((n) => n <= balance)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setAmount(n)}
                    className={`sticker min-h-10 px-4 text-sm ${amount === n ? "bg-primary text-primary-foreground" : "bg-card"}`}
                  >
                    {n}
                  </button>
                ))}
              <button
                type="button"
                onClick={() => setAmount(balance)}
                className={`sticker min-h-10 px-4 text-sm ${amount === balance ? "bg-primary text-primary-foreground" : "bg-card"}`}
              >
                Semua
              </button>
            </div>
            <label className="sr-only" htmlFor="amt">
              Jumlah suara
            </label>
            <input
              id="amt"
              autoFocus
              type="number"
              min={1}
              max={balance}
              value={amount}
              onChange={(e) =>
                setAmount(
                  Math.max(1, Math.min(balance, Number(e.target.value) || 1)),
                )
              }
              className="zine-input mt-2"
            />
            <label className="mt-4 block text-sm font-bold" htmlFor="msg">
              Pesan semangat (opsional)
            </label>
            <input
              id="msg"
              maxLength={140}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Semangat terus!"
              className="zine-input mt-2"
            />
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="zine-btn flex-1 bg-card"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={send}
                className="zine-btn flex-1 bg-primary text-primary-foreground"
              >
                Kirim {amount} suara
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
