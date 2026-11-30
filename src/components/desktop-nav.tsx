"use client";
import { usePathname, useRouter } from "next/navigation";
import GooeyNav from "@/components/reactbits/GooeyNav";

type Link = { href: string; label: string };

// GooeyNav marks the current page; navigation waits for the goo to settle so the transition is seen
export function DesktopNav({ links }: { links: Link[] }) {
  const pathname = usePathname();
  const router = useRouter();
  // homepage → brand item; /voting and every arena → "Voting"; otherwise the matching section
  const active = Math.max(0, links.findIndex((l) => (l.href === "/" ? pathname === "/" : pathname.startsWith(l.href))));

  return (
    <GooeyNav
      theme="light"
      size="sm"
      frame={false}
      color="#141414"
      activeTextColor="#f6f1e7"
      colors={["#d9381c", "#ffd23f", "#2f6bff", "#7ee0b5"]}
      items={links.map((l) => ({ label: l.label }))}
      activeIndex={active}
      // stock muted ink is 62% alpha (4.3:1 on the glass); 80% ink clears 4.5:1
      style={{ "--gn-muted": "rgb(20 20 20 / 0.8)" } as React.CSSProperties}
      onChange={(i) => setTimeout(() => router.push(links[i].href), 380)}
    />
  );
}
