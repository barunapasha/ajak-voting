import { Check, Clock, X } from "lucide-react";
import AnimatedContent from "@/components/reactbits/AnimatedContent";

const LABEL = {
  pending: "Menunggu verifikasi",
  paid: "Suara masuk",
  rejected: "Ditolak",
} as const;
const TONE = {
  pending: "bg-secondary",
  paid: "bg-mint",
  rejected: "bg-pink",
} as const;
export type OrderStatus = keyof typeof LABEL;

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`sticker ${TONE[status]}`}>{LABEL[status]}</span>;
}

export function OrderTracker({
  status,
  hasProof,
}: {
  status: OrderStatus;
  hasProof: boolean;
}) {
  const steps = [
    { t: "Pesanan dibuat", done: true },
    { t: "Bukti bayar dikirim", done: hasProof || status !== "pending" },
    {
      t: status === "rejected" ? "Ditolak admin" : "Diverifikasi, suara masuk",
      done: status !== "pending",
      bad: status === "rejected",
    },
  ];
  return (
    // role=list keeps list semantics on the div
    <AnimatedContent
      role="list"
      stagger={0.12}
      distance={20}
      duration={0.5}
      direction="horizontal"
      className="space-y-3"
    >
      {steps.map((s, i) => (
        <div role="listitem" key={i} className="flex items-center gap-3">
          <span
            className={`flex size-8 items-center justify-center rounded-full border-2 border-foreground ${s.bad ? "bg-pink" : s.done ? "bg-mint" : "bg-card"}`}
          >
            {s.bad ? (
              <X className="size-4" />
            ) : s.done ? (
              <Check className="size-4" />
            ) : (
              <Clock className="size-4" />
            )}
          </span>
          <span
            className={`font-semibold ${s.done ? "" : "text-muted-foreground"}`}
          >
            {s.t}
          </span>
        </div>
      ))}
    </AnimatedContent>
  );
}
