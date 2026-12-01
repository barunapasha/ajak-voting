"use client";
import { useEffect, useState } from "react";

export function Countdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, new Date(endsAt).getTime() - (now ?? 0));
  const parts = [
    ["Hari", Math.floor(ms / 864e5)],
    ["Jam", Math.floor(ms / 36e5) % 24],
    ["Menit", Math.floor(ms / 6e4) % 60],
    ["Detik", Math.floor(ms / 1e3) % 60],
  ] as const;
  if (now !== null && ms === 0)
    return <p className="sticker bg-muted">Voting ditutup</p>;
  return (
    <div className="flex gap-2" role="timer" aria-label="Sisa waktu voting">
      {parts.map(([label, v]) => (
        <div key={label} className="text-center">
          <div className="min-w-14 rounded-lg border-2 border-foreground bg-foreground px-2 py-1.5 font-display text-2xl font-extrabold tabular-nums text-background shadow-hard-sm">
            {now === null ? "--" : String(v).padStart(2, "0")}
          </div>
          <div className="mt-1 text-xs font-semibold text-muted-foreground">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}
