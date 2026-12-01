import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const fmt = (d: string) =>
  new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });

// news is derived from real event dates only; nothing here is written by hand
export async function SiteFooter() {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("slug,title,starts_at,ends_at")
    .order("starts_at", { ascending: false })
    .limit(6);
  const now = Date.now();
  const news = (events ?? [])
    .flatMap((e) => {
      const end = new Date(e.ends_at).getTime();
      const items = [
        { at: e.starts_at, text: `Voting ${e.title} dibuka`, slug: e.slug },
      ];
      if (end < now)
        items.push({
          at: e.ends_at,
          text: `Voting ${e.title} selesai`,
          slug: e.slug,
        });
      else if (end - now < 7 * 864e5)
        items.push({
          at: e.ends_at,
          text: `${e.title} ditutup ${fmt(e.ends_at)}`,
          slug: e.slug,
        });
      return items;
    })
    .sort((a, b) => +new Date(b.at) - +new Date(a.at))
    .slice(0, 4);

  return (
    <footer className="mt-20 border-t-2 border-foreground pb-24 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-[1.5fr_1fr] md:px-8">
        <section aria-labelledby="kabar">
          <h2 id="kabar" className="text-2xl font-extrabold">
            Kabar terbaru
          </h2>
          {news.length === 0 ? (
            <p className="mt-3 text-foreground/75">
              Belum ada kabar. Event baru akan muncul di sini.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-foreground/20">
              {news.map((n) => (
                <li key={n.text}>
                  <Link
                    href={`/voting/${n.slug}`}
                    className="flex gap-4 py-3 hover:underline"
                  >
                    <time
                      dateTime={n.at}
                      className="w-16 shrink-0 text-sm font-extrabold tabular-nums"
                    >
                      {fmt(n.at)}
                    </time>
                    <span>{n.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="space-y-4 text-sm">
          <p className="font-display text-xl font-extrabold">
            AJAK<span className="text-primary">·</span>VOTE
          </p>
          <p className="text-foreground/75">
            Prototipe fitur voting untuk AJAK MAIN. Pembayaran QRIS di sini
            masih demo dan diverifikasi manual oleh admin.
          </p>
          <nav
            aria-label="Tautan footer"
            className="flex flex-wrap gap-x-5 gap-y-2 font-semibold"
          >
            <Link href="/paket" className="hover:underline">
              Paket suara
            </Link>
            <Link href="/syarat" className="hover:underline">
              Syarat
            </Link>
            <Link href="/privasi" className="hover:underline">
              Privasi
            </Link>
            <a
              href="https://ajakmain.inlifesurabaya.com"
              className="hover:underline"
            >
              AJAK MAIN
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
