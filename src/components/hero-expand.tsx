"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import ScrollExpand from "@/components/reactbits/ScrollExpand";
import { useMediaQuery } from "@/hooks/use-media-query";

const SCROLL = 0.9; // viewport-heights of scroll to fully expand

// First impression: the "Suaramu, jagoanmu." box opens like a window as the page scrolls.
// Desktop: it opens straight into the event section (children), so the homepage ends there.
// Phones: one screen can't hold the section + bottom tab bar, so the window opens to a short pitch
// and the section follows right after.
export function HeroExpand({ children }: { children: ReactNode }) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  return (
    <>
      {/* full-bleed: break out of <main>'s column; html has overflow-x: clip so 100vw can't cause sideways scroll */}
      <section aria-labelledby="hero-title" className="relative -mt-[5.5rem] ml-[calc(50%-50vw)] w-screen">
        <h1 id="hero-title" className="sr-only">Suaramu, jagoanmu. Voting kampus AJAK MAIN.</h1>
        {/* "#event" lands where the window is fully open (desktop) */}
        {isDesktop && <div id="event" aria-hidden className="absolute left-0" style={{ top: `${SCROLL * 100}vh` }} />}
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
          scrollDistance={SCROLL}
          holdDistance={isDesktop ? 0.45 : 0.25}
          overlayScrim={isDesktop ? 0.35 : 0.6}
          // photo dimmed so white text stays readable over the bright sky part
          className="font-display [&_img]:brightness-[0.55] [&_img]:saturate-[1.2]"
        >
          {isDesktop ? (
            <div className="mx-auto w-full max-w-7xl font-sans text-left text-white">{children}</div>
          ) : (
            <div className="max-w-2xl font-sans text-white">
              <p className="text-lg">Dukung kandidat favoritmu di event kampus AJAK MAIN. Suara didapat dari paket suara atau belanja produk Telkomsel.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href="#event" className="zine-btn bg-primary text-primary-foreground">Pilih event</a>
                <Link href="/paket" className="zine-btn bg-card text-foreground">Lihat paket suara</Link>
              </div>
            </div>
          )}
        </ScrollExpand>
      </section>
      {!isDesktop && (
        <section id="event" className="mt-6 scroll-mt-24">
          {children}
        </section>
      )}
    </>
  );
}
