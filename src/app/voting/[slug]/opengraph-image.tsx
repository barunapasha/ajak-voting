import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import { accentFor, MUTED } from "@/lib/accent";

// link preview card for WhatsApp / IG / X
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Event voting di AJAK·VOTE";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // public data only, so the plain anon client is enough (no cookies needed for a crawler)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
  const { data: e } = await supabase
    .from("events")
    .select("id,title,organizer,location,ends_at")
    .eq("slug", slug)
    .maybeSingle();
  const [{ data: totals }, { data: cands }] = e
    ? await Promise.all([
        supabase
          .from("candidate_totals")
          .select("candidate_id,total")
          .eq("event_id", e.id),
        supabase.from("candidates").select("id,name").eq("event_id", e.id),
      ])
    : [{ data: [] }, { data: [] }];
  const total = (totals ?? []).reduce((a, t) => a + t.total, 0);
  const lead = (totals ?? []).reduce<{
    candidate_id: string;
    total: number;
  } | null>((b, t) => (!b || t.total > b.total ? t : b), null);
  const tied =
    !!lead && (totals ?? []).filter((t) => t.total === lead.total).length > 1;
  const leader =
    lead && lead.total > 0 && !tied
      ? (cands ?? []).find((c) => c.id === lead.candidate_id)?.name
      : null;
  const bodyText = `${e?.organizer ?? "AJAK MAIN"} Hasil akhir Voting dibuka Juara Memimpin ${(cands ?? []).map((c) => c.name).join(" ")} Skor masih imbang. Dukung jagoanmu! Jadilah pendukung pertama 0123456789. suara · ${e?.location ?? ""} AJAK·VOTE Suaramu, jagoanmu.`;
  const [display, body, bodyBold] = await Promise.all([
    loadFont("Bricolage Grotesque", 800, e?.title ?? "Event voting"),
    loadFont("Schibsted Grotesk", 500, bodyText),
    loadFont("Schibsted Grotesk", 800, bodyText),
  ]);
  const finished = e ? new Date(e.ends_at) < new Date() : false;
  const a = !e || finished ? MUTED : accentFor(slug);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#f6f1e7",
        padding: 48,
        fontFamily: body ? "Body" : undefined,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          border: "6px solid #141414",
          borderRadius: 32,
          overflow: "hidden",
          background: "#fffdf8",
          boxShadow: "12px 12px 0 #141414",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: a.bg,
            color: a.ink,
            padding: "22px 40px",
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          <span>{e?.organizer ?? "AJAK MAIN"}</span>
          <span>{finished ? "Hasil akhir" : "Voting dibuka"}</span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            padding: "36px 40px",
            color: "#141414",
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: display ? "Display" : undefined,
              fontSize: 76,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -2,
            }}
          >
            {e?.title ?? "Event voting"}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              fontSize: 34,
            }}
          >
            <span>
              {leader
                ? `${finished ? "Juara" : "Memimpin"}: ${leader}`
                : tied && total > 0
                  ? "Skor masih imbang. Dukung jagoanmu!"
                  : "Jadilah pendukung pertama"}
            </span>
            <span style={{ fontWeight: 700 }}>
              {total.toLocaleString("id-ID")} suara · {e?.location ?? ""}
            </span>
          </div>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 20,
          fontSize: 30,
          fontWeight: 800,
          color: "#141414",
        }}
      >
        <span>AJAK·VOTE</span>
        <span>Suaramu, jagoanmu.</span>
      </div>
    </div>,
    {
      ...size,
      // body font first: it's the default for every element without an explicit fontFamily
      fonts: [
        ...(body
          ? [
              {
                name: "Body",
                data: body,
                weight: 500 as const,
                style: "normal" as const,
              },
            ]
          : []),
        ...(bodyBold
          ? [
              {
                name: "Body",
                data: bodyBold,
                weight: 800 as const,
                style: "normal" as const,
              },
            ]
          : []),
        ...(display
          ? [
              {
                name: "Display",
                data: display,
                weight: 800 as const,
                style: "normal" as const,
              },
            ]
          : []),
      ],
    },
  );
}

// Fetch just the glyphs needed from Google Fonts; if that fails the image still renders in the default font.
async function loadFont(family: string, weight: number, text: string) {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`,
      )
    ).text();
    const url = css.match(
      /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/,
    )?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}
