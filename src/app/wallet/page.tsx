import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { num, rupiah } from "@/lib/format";
import { StatusBadge, type OrderStatus } from "@/components/order-status";
import AnimatedContent from "@/components/reactbits/AnimatedContent";

export const revalidate = 0;
const SOURCE: Record<string, string> = {
  registration_bonus: "Bonus akun baru",
  ballot_purchase: "Beli paket suara",
  product_bonus: "Bonus belanja produk",
  vote_spent: "Suara diberikan",
};

export default async function WalletPage() {
  const { supabase, user, profile, balance } = await getSession();
  if (!user) redirect("/login?next=/wallet");
  const [{ data: ledger }, { data: orders }] = await Promise.all([
    supabase
      .from("vote_ledger")
      .select("id,delta,source,created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("orders")
      .select("id,amount,status,vote_credit,created_at,products(name)")
      .order("created_at", { ascending: false }),
  ]);
  const date = (d: string) =>
    new Date(d).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    });

  return (
    <div className="space-y-8">
      <section className="zine-card flex flex-col gap-4 bg-secondary p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold">Halo, {profile?.name}</p>
          <p className="font-display text-5xl font-extrabold">
            {num(balance)} <span className="text-2xl">suara</span>
          </p>
          <p className="text-sm">Berlaku untuk semua event voting.</p>
        </div>
        <Link
          href="/paket"
          className="zine-btn bg-primary text-primary-foreground"
        >
          Tambah suara
        </Link>
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="zine-card p-6">
          <h2 className="text-xl font-extrabold">Pesanan</h2>
          {!orders?.length && (
            <p className="mt-3 text-sm text-muted-foreground">
              Belum ada pesanan.{" "}
              <Link href="/paket" className="font-bold underline">
                Mulai belanja
              </Link>
            </p>
          )}
          <ul className="mt-3 divide-y-2 divide-foreground/10">
            {orders?.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/checkout/${o.id}`}
                  className="flex items-center justify-between gap-3 py-3 hover:underline"
                >
                  <span>
                    <b>
                      {(o.products as unknown as { name: string } | null)?.name}
                    </b>
                    <span className="block text-xs text-muted-foreground">
                      {date(o.created_at)} · {rupiah(o.amount)} ·{" "}
                      {o.vote_credit} suara
                    </span>
                  </span>
                  <StatusBadge status={o.status as OrderStatus} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="zine-card p-6">
          <h2 className="text-xl font-extrabold">Riwayat suara</h2>
          {/* role=list: a div wrapper can't sit inside <ul> */}
          <AnimatedContent
            role="list"
            stagger={0.06}
            distance={18}
            duration={0.5}
            className="mt-3 divide-y-2 divide-foreground/10"
          >
            {ledger?.map((l) => (
              <div
                role="listitem"
                key={l.id}
                className="flex justify-between py-3"
              >
                <span>
                  <b>{SOURCE[l.source] ?? l.source}</b>
                  <span className="block text-xs text-muted-foreground">
                    {date(l.created_at)}
                  </span>
                </span>
                <span
                  className={`font-extrabold ${l.delta > 0 ? "text-success" : "text-destructive"}`}
                >
                  {l.delta > 0 ? "+" : ""}
                  {num(l.delta)}
                </span>
              </div>
            ))}
          </AnimatedContent>
        </section>
      </div>
    </div>
  );
}
