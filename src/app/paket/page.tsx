import { getSession } from "@/lib/supabase/server";
import { Pricing, type VotePackage } from "@/components/ui/pricing";

export const revalidate = 0;

export default async function PaketPage() {
  const { supabase, user } = await getSession();
  const { data } = await supabase
    .from("products")
    .select("id,kind,name,description,price,vote_credit")
    .eq("active", true) // explicit: admins can read inactive products (migration-02), shoppers must never see them
    .order("price");
  const all = (data ?? []) as VotePackage[];
  return (
    <div className="space-y-12">
      <header className="max-w-2xl">
        <h1 className="text-4xl font-extrabold md:text-5xl">
          Paket suara & produk berhadiah suara
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Bayar via QRIS, admin verifikasi, suara langsung masuk dompet. Berlaku
          untuk semua event.
        </p>
      </header>
      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold">Paket suara</h2>
        <Pricing
          plans={all.filter((p) => p.kind === "ballot")}
          signedIn={!!user}
        />
      </section>
      <section id="produk" className="scroll-mt-24 space-y-4">
        <h2 className="text-2xl font-extrabold">Belanja produk, dapat suara</h2>
        <p className="text-muted-foreground">
          Kuota & kartu perdana Telkomsel dengan bonus suara.
        </p>
        <Pricing
          plans={all.filter((p) => p.kind === "product")}
          signedIn={!!user}
        />
      </section>
    </div>
  );
}
