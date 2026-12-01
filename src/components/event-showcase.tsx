"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import FlexCarousel from "@/components/reactbits/FlexCarousel";
import { num } from "@/lib/format";

export type ShowEvent = {
  slug: string;
  title: string;
  organizer: string | null;
  location: string | null;
  ends_at: string;
  cover_url: string | null;
  total: number;
  candidates: number;
};

const INKS = [
  ["#d9381c", "#fff"],
  ["#ffd23f", "#141414"],
  ["#2f6bff", "#fff"],
  ["#7ee0b5", "#141414"],
  ["#ff8fc7", "#141414"],
];
const pad = (n: number) => String(n).padStart(2, "0");
const when = (d: string) =>
  new Date(d).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

// drawn poster, used until the event has a cover photo
async function drawPoster(e: ShowEvent, i: number) {
  await document.fonts.ready;
  const [bg, ink] = INKS[i % INKS.length];
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = 840;
  const g = c.getContext("2d")!;
  const css = getComputedStyle(document.body);
  const display =
    css.getPropertyValue("--font-bricolage").trim() || "sans-serif";
  const body = css.getPropertyValue("--font-body").trim() || "sans-serif";
  g.fillStyle = bg;
  g.fillRect(0, 0, 600, 840);
  g.strokeStyle = ink;
  g.lineWidth = 6;
  g.strokeRect(24, 24, 552, 792);
  g.fillStyle = ink;
  g.font = `800 34px ${body}`;
  g.fillText("AJAK·VOTE", 56, 92);
  // shrink until the longest single word fits the 488px measure (e.g. "LINGKUNGAN")
  const words = e.title.toUpperCase().split(" ");
  let size = 86;
  g.font = `800 ${size}px ${display}`;
  while (
    size > 44 &&
    Math.max(...words.map((w) => g.measureText(w).width)) > 488
  ) {
    size -= 4;
    g.font = `800 ${size}px ${display}`;
  }
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && g.measureText(`${last} ${w}`).width < 488)
      lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  lines.slice(0, 5).forEach((l, k) => g.fillText(l, 56, 250 + k * size * 1.07));
  g.font = `700 30px ${body}`;
  g.fillText(e.organizer ?? "", 56, 700);
  g.font = `500 28px ${body}`;
  g.fillText(
    `${e.location ?? ""} · tutup ${new Date(e.ends_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`,
    56,
    748,
  );
  return c.toDataURL("image/png");
}

export function EventShowcase({ events }: { events: ShowEvent[] }) {
  const router = useRouter();
  const stage = useRef<HTMLDivElement>(null);
  const [srcs, setSrcs] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    Promise.all(
      events.map((e, i) =>
        e.cover_url ? Promise.resolve(e.cover_url) : drawPoster(e, i),
      ),
    ).then(setSrcs);
  }, [events]);

  const e = events[index] ?? events[0];
  const open = new Date(e.ends_at) > new Date();
  // drive the carousel through its own keyboard handler
  const step = (key: "ArrowLeft" | "ArrowRight") =>
    stage.current
      ?.querySelector('[role="region"]')
      ?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

  return (
    <div>
      {/* stage taller than the cards (0.68) so the liquid bend never clips */}
      <div ref={stage} className="h-[360px] md:h-[clamp(250px,40vh,430px)]">
        {srcs && (
          <FlexCarousel
            preset="liquid"
            intro="rise"
            fit="portrait"
            cardHeight={0.68}
            captions={false}
            captureWheel
            focusOnClick={false}
            items={events.map((ev, i) => ({
              src: srcs[i],
              alt: ev.title,
              title: ev.title,
            }))}
            onChange={setIndex}
            onSelect={(i) => router.push(`/voting/${events[i].slug}`)}
          />
        )}
      </div>

      <article
        className="zine-card mx-auto mt-3 flex max-w-3xl flex-col overflow-hidden md:flex-row"
        aria-live="polite"
      >
        <div className="flex items-center gap-3 bg-secondary px-6 py-4 md:flex-col md:justify-center md:gap-0 md:px-7">
          <span className="font-display text-5xl font-extrabold leading-none tabular-nums">
            {pad(index + 1)}
          </span>
          <span className="text-sm font-bold text-foreground/70">
            dari {pad(events.length)}
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-3 border-t-2 border-dashed border-foreground p-5 md:border-l-2 md:border-t-0 md:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`sticker ${open ? "bg-mint" : "bg-muted"}`}>
              {open && (
                <span className="size-2 rounded-full bg-success" aria-hidden />
              )}
              {open ? "Buka" : "Selesai"}
            </span>
            <span className="text-sm font-semibold text-foreground/80">
              {e.organizer}
            </span>
          </div>
          {/* always 2 lines tall so the pager never jumps between events */}
          <h3
            className="line-clamp-2 min-h-[2.4em] text-2xl font-extrabold leading-[1.2] md:text-3xl"
            title={e.title}
          >
            {e.title}
          </h3>
          <p className="text-sm font-semibold">
            {num(e.total)} suara · {e.candidates} kandidat · {e.location} ·{" "}
            {open ? "tutup" : "selesai"} {when(e.ends_at)} WIB
          </p>
        </div>
        <div className="flex items-center p-5 pt-0 md:p-6 md:pl-0">
          <Link
            href={`/voting/${e.slug}`}
            className="zine-btn w-full bg-primary text-primary-foreground md:w-auto"
          >
            {open ? "Masuk arena" : "Lihat hasil"}
          </Link>
        </div>
      </article>

      <div className="mx-auto mt-3 flex max-w-xs items-center gap-3">
        <button
          onClick={() => step("ArrowLeft")}
          aria-label="Event sebelumnya"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-card text-foreground shadow-hard-sm active:translate-y-0.5 active:shadow-none"
        >
          <ChevronLeft className="size-5" />
        </button>
        <div
          className="h-2 flex-1 overflow-hidden rounded-full border-2 border-foreground bg-card"
          aria-hidden
        >
          <div
            className="h-full bg-foreground transition-[width] duration-300 ease-out"
            style={{ width: `${((index + 1) / events.length) * 100}%` }}
          />
        </div>
        <button
          onClick={() => step("ArrowRight")}
          aria-label="Event berikutnya"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-card text-foreground shadow-hard-sm active:translate-y-0.5 active:shadow-none"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      {/* the WebGL canvas isn't readable by assistive tech, so list every event as plain links too */}
      <ul className="sr-only">
        {events.map((ev) => (
          <li key={ev.slug}>
            <Link href={`/voting/${ev.slug}`}>{ev.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
