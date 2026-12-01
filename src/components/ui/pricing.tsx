"use client";
// Adapted from 21st.dev "simple pricing".
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import NumberFlow from "@number-flow/react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

export type VotePackage = {
  id: string;
  kind: "ballot" | "product";
  name: string;
  description: string | null;
  price: number;
  vote_credit: number;
};

export function Pricing({
  plans,
  signedIn,
}: {
  plans: VotePackage[];
  signedIn: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  // base rate = the dearest per-vote price (smallest package); bigger packages show the difference as bonus
  const base = Math.max(
    ...plans
      .filter((p) => p.kind === "ballot")
      .map((p) => p.price / Math.max(1, p.vote_credit)),
  );
  // badge marks a verifiable fact (lowest price per vote), not an invented best seller
  const ballots = plans.filter((p) => p.kind === "ballot");
  const popular =
    ballots.length > 1
      ? ballots.reduce((a, b) =>
          b.price / b.vote_credit < a.price / a.vote_credit ? b : a,
        ).id
      : undefined;

  async function buy(p: VotePackage) {
    if (!signedIn) return router.push("/login?next=/paket");
    setBusy(p.id);
    const { data, error } = await createClient().rpc("create_order", {
      p_product: p.id,
      p_qty: 1,
    });
    setBusy(null);
    if (error) return toast.error(error.message);
    router.push(`/checkout/${(data as { id: string }).id}`);
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {plans.map((p, i) => {
        const isPopular = p.id === popular;
        const bonus =
          p.kind === "ballot"
            ? Math.round(p.vote_credit - p.price / base)
            : p.vote_credit;
        return (
          <motion.div
            key={p.id}
            initial={{ y: 30, opacity: 0 }}
            whileInView={{ y: isPopular ? -8 : 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{
              type: "spring",
              stiffness: 120,
              damping: 20,
              delay: i * 0.06,
            }}
            className="relative h-full"
          >
            {isPopular && (
              // outside the card: SpotlightCard clips overflow, and the sticker must overhang the corner
              <span className="sticker absolute -top-3 right-4 z-10 rotate-3 bg-primary text-primary-foreground">
                Paling hemat per suara
              </span>
            )}
            {/* hover lift on the card, not the motion wrapper, so it can't fight the entrance transform */}
            <SpotlightCard
              theme="light"
              spotlightColor={isPopular ? "#d9381c" : "#ffd23f"}
              intensity={0.9}
              borderGlow={1}
              className={cn(
                // Tailwind 4 translate/scale are their own CSS properties, so transition those (not `transform`)
                "zine-card flex h-full flex-col transition-[translate,scale,box-shadow] duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                "md:hover:-translate-y-2 md:hover:scale-[1.02] md:hover:[--spotlight-card-shadow:0_18px_34px_rgb(20_20_20/0.22)]",
                "active:scale-[0.99] motion-reduce:translate-none motion-reduce:scale-100",
              )}
              style={
                {
                  "--spotlight-card-surface": isPopular
                    ? "rgb(255 210 63 / 0.85)"
                    : "rgb(255 253 248 / 0.6)",
                  "--spotlight-card-border": "rgb(255 255 255 / 0.7)",
                  "--spotlight-card-shadow": "0 6px 14px rgb(20 20 20 / 0.14)",
                } as React.CSSProperties
              }
            >
              <h3 className="text-xl font-extrabold">{p.name}</h3>
              <div className="mt-4 font-display text-4xl font-extrabold">
                <NumberFlow
                  value={p.price}
                  format={{
                    style: "currency",
                    currency: "IDR",
                    maximumFractionDigits: 0,
                  }}
                  locales="id-ID"
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="sticker bg-mint">{p.vote_credit} suara</span>
                {bonus > 0 && p.kind === "ballot" && (
                  <span className="sticker bg-pink">+{bonus} bonus</span>
                )}
              </div>
              <p
                className={cn(
                  "mt-3 flex-1 text-sm",
                  isPopular ? "text-foreground/80" : "text-muted-foreground",
                )}
              >
                {p.description}
              </p>
              {p.kind === "ballot" && (
                <p className="mt-2 text-xs font-semibold">
                  ≈ Rp
                  {Math.round(p.price / p.vote_credit).toLocaleString("id-ID")}{" "}
                  per suara
                </p>
              )}
              <button
                disabled={busy === p.id}
                onClick={() => buy(p)}
                className={cn(
                  "zine-btn mt-5 w-full",
                  isPopular || p.kind === "ballot"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card",
                )}
              >
                {busy === p.id
                  ? "Membuat pesanan…"
                  : p.kind === "ballot"
                    ? "Beli paket"
                    : "Beli produk"}
              </button>
            </SpotlightCard>
          </motion.div>
        );
      })}
    </div>
  );
}
