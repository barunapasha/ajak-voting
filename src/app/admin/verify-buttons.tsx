"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function VerifyButtons({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function act(approve: boolean) {
    if (!approve && !confirm("Tolak pesanan ini?")) return;
    setBusy(true);
    const { error } = await createClient().rpc("verify_order", {
      p_order: orderId,
      p_approve: approve,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(
      approve ? "Disetujui, suara dikreditkan." : "Pesanan ditolak.",
    );
    router.refresh();
  }
  return (
    <div className="flex gap-2">
      <button
        disabled={busy}
        onClick={() => act(true)}
        className="zine-btn min-h-9 bg-mint px-3 text-sm"
      >
        Setujui
      </button>
      <button
        disabled={busy}
        onClick={() => act(false)}
        className="zine-btn min-h-9 bg-card px-3 text-sm"
      >
        Tolak
      </button>
    </div>
  );
}
