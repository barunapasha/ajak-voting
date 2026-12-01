"use client";
import { motion } from "framer-motion";
import NumberFlow from "@number-flow/react";
import { Crown } from "lucide-react";
import type { Ranked } from "./arena";

// order 2-1-3 like a real podium; heights encode rank
const SLOTS = [
  { rank: 2, h: "h-24", bg: "bg-muted" },
  { rank: 1, h: "h-36", bg: "bg-secondary" },
  { rank: 3, h: "h-16", bg: "bg-pink" },
];

export function Podium({ ranked }: { ranked: Ranked[] }) {
  // competition ranking: equal scores share a rank (1, 1, 3…), so a tie never crowns one person
  const rankOf = (total: number) =>
    1 + ranked.filter((r) => r.total > total).length;
  return (
    <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
      {SLOTS.map((s, i) => {
        const c = ranked[s.rank - 1];
        return (
          <motion.div
            key={s.rank}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              delay: i * 0.06,
              duration: 0.4,
              ease: [0.2, 0, 0, 1],
            }}
            className="flex flex-col items-center text-center"
          >
            {c ? (
              <>
                {c.total > 0 ? (
                  <span
                    className={`sticker mb-2 ${rankOf(c.total) === 1 ? "rotate-[-4deg] bg-primary text-primary-foreground" : "bg-card"}`}
                  >
                    {rankOf(c.total) === 1 && <Crown className="size-3.5" />}
                    Juara {rankOf(c.total)}
                  </span>
                ) : (
                  <span className="sticker mb-2 bg-muted">Belum ada suara</span>
                )}
                <p className="line-clamp-2 text-sm font-extrabold sm:text-base">
                  {c.name}
                </p>
                <p className="text-xs font-semibold text-muted-foreground">
                  <NumberFlow value={c.total} /> suara
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">—</p>
            )}
            <div
              className={`mt-2 flex w-full items-start justify-center rounded-t-xl border-2 border-b-0 border-foreground pt-2 font-display text-3xl font-extrabold ${s.h} ${s.bg}`}
            >
              {s.rank}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
