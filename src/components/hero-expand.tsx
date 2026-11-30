"use client";
import Link from "next/link";
import ScrollExpand from "@/components/reactbits/ScrollExpand";
import { useMediaQuery } from "@/hooks/use-media-query";

// First impression: the "Suaramu, jagoanmu." box opens like a window as the page scrolls.
// Window-scroll driven (passive listener), so nothing locks scrolling on phones.
export function HeroExpand() {
  // on phones a 72% box is narrower than the title, so start wider there
  const isDesktop = useMediaQuery("(min-width: 768px)");
  return (
    // full-bleed: break out of <main>'s column to the viewport edges; html has overflow-x: clip so 100vw's scrollbar width can't cause sideways scroll
    <section aria-labelledby="hero-title" className="relative -mt-[5.5rem] ml-[calc(50%-50vw)] w-screen">
      <h1 id="hero-title" className="sr-only">Suaramu, jagoanmu. Voting kampus AJAK MAIN.</h1>
      <ScrollExpand
        useWindowScroll
        src="/background.jpeg"
        alt=""
        title="Suaramu, jagoanmu."
        scrollHint="Gulir untuk mulai"
        startWidth={isDesktop ? 72 : 88}
        startHeight={46}
        startRadius={28}
        endRadius={0}
        mediaZoom={1.25}
        scrollDistance={0.9}
        holdDistance={0.25}
        overlayScrim={0.6}
        // photo dimmed so the white title stays readable over the bright sky part
        className="font-display [&_img]:brightness-[0.62] [&_img]:saturate-[1.2]"
      >
        <div className="max-w-2xl font-sans text-white">
          <p className="text-lg md:text-2xl">
            Dukung kandidat favoritmu di event kampus AJAK MAIN. Suara didapat dari paket suara atau belanja produk Telkomsel.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#event" className="zine-btn bg-primary text-primary-foreground">Pilih event</a>
            <Link href="/paket" className="zine-btn bg-card text-foreground">Lihat paket suara</Link>
          </div>
          <ul className="mx-auto mt-8 grid max-w-xl gap-3 text-left text-sm md:grid-cols-2">
            <li className="glass rounded-xl p-4 text-foreground">
              <b>Paket suara</b>
              <span className="block">Rp10.000 untuk 10 suara, paket besar dapat bonus.</span>
            </li>
            <li className="glass rounded-xl p-4 text-foreground">
              <b>Belanja produk</b>
              <span className="block">Kuota dan kartu perdana Telkomsel memberi 5 sampai 15 suara.</span>
            </li>
          </ul>
          <p className="mt-4 text-sm text-white/85">Suara masuk dompet setelah admin memverifikasi pembayaran, lalu bisa dikirim ke kandidat mana saja.</p>
        </div>
      </ScrollExpand>
    </section>
  );
}
