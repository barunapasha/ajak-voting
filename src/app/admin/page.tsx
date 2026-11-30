import { notFound } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { rupiah } from "@/lib/format";
import { StatusBadge, type OrderStatus } from "@/components/order-status";
import { VerifyButtons } from "./verify-buttons";

export const revalidate = 0;

export default async function AdminPage() {
  const { supabase, profile } = await getSession();
  if (!profile?.is_admin) notFound();
  const { data: orders } = await supabase
    .from("orders")
    .select("id,user_id,amount,unique_code,status,vote_credit,proof_url,created_at,products(name)")
    .order("status", { ascending: false }) // 'pending' sorts before 'paid'/'rejected' descending
    .order("created_at", { ascending: false })
    .limit(100);
  const proofs = await Promise.all(
    (orders ?? []).map(async (o) => (o.proof_url ? (await supabase.storage.from("proofs").createSignedUrl(o.proof_url, 600)).data?.signedUrl : null)),
  );
  const pending = orders?.filter((o) => o.status === "pending").length ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-extrabold">Verifikasi pembayaran</h1>
        </div>
        <span className="sticker bg-secondary">{pending} menunggu</span>
      </header>
      <div className="zine-card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b-2 border-foreground bg-muted">
            <tr>{["Waktu", "Produk", "Pembeli", "Nominal", "Suara", "Bukti", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-extrabold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {orders?.map((o, i) => (
              <tr key={o.id} className="border-b border-foreground/10">
                <td className="px-4 py-3">{new Date(o.created_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Jakarta" })}</td>
                <td className="px-4 py-3 font-semibold">{(o.products as unknown as { name: string } | null)?.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{o.user_id.slice(0, 8)}</td>
                <td className="px-4 py-3 font-bold tabular-nums">{rupiah(o.amount)}</td>
                <td className="px-4 py-3">{o.vote_credit}</td>
                <td className="px-4 py-3">{proofs[i] ? <a href={proofs[i]!} target="_blank" rel="noreferrer" className="font-bold underline">Lihat</a> : <span className="text-muted-foreground">—</span>}</td>
                <td className="px-4 py-3"><StatusBadge status={o.status as OrderStatus} /></td>
                <td className="px-4 py-3">{o.status === "pending" && <VerifyButtons orderId={o.id} />}</td>
              </tr>
            ))}
            {!orders?.length && <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">Belum ada pesanan.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
