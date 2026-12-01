import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { rupiah } from "@/lib/format";
import {
  OrderTracker,
  StatusBadge,
  type OrderStatus,
} from "@/components/order-status";
import { ProofUpload } from "./proof-upload";
import { CircleCheck } from "lucide-react";

export const revalidate = 0;

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await getSession();
  if (!user) redirect(`/login?next=/checkout/${id}`);
  const { data: o } = await supabase
    .from("orders")
    .select("*, products(name,kind)")
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();
  const amount = rupiah(o.amount);
  const code = String(o.unique_code).padStart(3, "0");

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[1fr_300px]">
      <section className="zine-card space-y-5 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">Pembayaran</h1>
          <StatusBadge status={o.status as OrderStatus} />
        </div>
        <p className="text-muted-foreground">
          {o.products?.name} × {o.qty}, dapat{" "}
          <b className="text-foreground">{o.vote_credit} suara</b>
        </p>
        {o.status === "pending" && (
          <>
            <div className="rounded-xl border-2 border-foreground bg-secondary p-5 text-center">
              <p className="text-sm font-bold">Bayar tepat sejumlah</p>
              <p className="mt-1 font-display text-4xl font-extrabold tabular-nums">
                {amount.slice(0, -3)}
                <span className="rounded bg-primary px-1 text-primary-foreground">
                  {amount.slice(-3)}
                </span>
              </p>
              <p className="mt-2 text-xs">
                3 digit terakhir ({code}) adalah kode unik agar pembayaranmu
                mudah dicocokkan.
              </p>
            </div>
            <div className="mx-auto w-48 rounded-xl border-2 border-foreground bg-card p-3 text-center">
              {/* ponytail: demo QRIS placeholder, swap for the merchant's real QRIS image */}
              <div
                className="aspect-square rounded-md bg-[repeating-conic-gradient(var(--foreground)_0_25%,transparent_0_50%)] bg-[length:16px_16px]"
                aria-hidden
              />
              <p className="mt-2 text-xs font-bold">QRIS · DEMO</p>
            </div>
            {o.proof_url ? (
              <p className="flex items-center justify-center gap-2 font-semibold">
                <CircleCheck className="size-5 text-success" /> Bukti sudah
                dikirim. Menunggu verifikasi admin.
              </p>
            ) : (
              <ProofUpload orderId={o.id} userId={user.id} />
            )}
          </>
        )}
        {o.status === "paid" && (
          <Link
            href="/"
            className="zine-btn w-full bg-primary text-primary-foreground"
          >
            Pakai suaramu sekarang
          </Link>
        )}
      </section>
      <aside className="zine-card h-fit p-6">
        <h2 className="mb-4 font-extrabold">Status pesanan</h2>
        <OrderTracker
          status={o.status as OrderStatus}
          hasProof={!!o.proof_url}
        />
      </aside>
    </div>
  );
}
