"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import GooeyNav from "@/components/reactbits/GooeyNav";

type Link = { href: string; label: string };

// navigation waits for the goo animation to settle
export function DesktopNav({ links }: { links: Link[] }) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    links.forEach((l) => router.prefetch(l.href));
  }, [links, router]);
  const active = Math.max(
    0,
    links.findIndex((l) =>
      l.href === "/" ? pathname === "/" : pathname.startsWith(l.href),
    ),
  );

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
      // 80% ink: stock 62% fails 4.5:1 on the glass
      style={{ "--gn-muted": "rgb(20 20 20 / 0.8)" } as React.CSSProperties}
      onChange={(i) => setTimeout(() => router.push(links[i].href), 380)}
    />
  );
}
