import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { rupiah } from "@/lib/format";
import { StatusBadge, type OrderStatus } from "@/components/order-status";
import { VerifyButtons } from "./verify-buttons";
import { ArrowLeft } from "lucide-react";
import {
  CandidateDelete,
  CandidateForm,
  EventsManager,
  ProductForm,
  ProductToggle,
  type CandidateRow,
  type EventRow,
  type ProductRow,
} from "./admin-forms";

type SB = Awaited<ReturnType<typeof getSession>>["supabase"];
const when = (d: string) =>
  new Date(d).toLocaleString("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
const TABLE =
  "w-full text-left text-sm [&_tbody_tr:nth-child(even)]:bg-muted/50 [&_td]:px-4 [&_td]:py-2.5 [&_th]:px-4 [&_th]:py-2.5";
const THEAD =
  "sticky top-0 border-b border-border bg-card text-xs uppercase tracking-wide text-muted-foreground";

function Head({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      {children}
    </div>
  );
}

export async function Payments({ supabase }: { supabase: SB }) {
  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id,user_id,amount,status,vote_credit,proof_url,created_at,products(name),profiles(name)",
    )
    .order("status", { ascending: false }) // 'pending' sorts before 'paid'/'rejected' descending
    .order("created_at", { ascending: false })
    .limit(100);
  const proofs = await Promise.all(
    (orders ?? []).map(async (o) =>
      o.proof_url
        ? (
            await supabase.storage
              .from("proofs")
              .createSignedUrl(o.proof_url, 600)
          ).data?.signedUrl
        : null,
    ),
  );
  const pending = orders?.filter((o) => o.status === "pending").length ?? 0;
  return (
    <section className="space-y-4">
      <Head title="Verifikasi pembayaran">
        <span className="sticker bg-secondary">{pending} menunggu</span>
      </Head>
      <div className="zine-card max-h-[75vh] overflow-auto">
        <table className={`${TABLE} min-w-[760px]`}>
          <thead className={THEAD}>
            <tr>
              {[
                "Waktu",
                "Produk",
                "Pembeli",
                "Nominal",
                "Suara",
                "Bukti",
                "Status",
                "",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders?.map((o, i) => (
              <tr key={o.id}>
                <td>{when(o.created_at)}</td>
                <td className="font-semibold">
                  {(o.products as unknown as { name: string } | null)?.name}
                </td>
                <td className="font-semibold" title={o.user_id}>
                  {(o.profiles as unknown as { name: string } | null)?.name ??
                    o.user_id.slice(0, 8)}
                </td>
                <td className="font-bold tabular-nums">{rupiah(o.amount)}</td>
                <td>{o.vote_credit}</td>
                <td>
                  {proofs[i] ? (
                    <a
                      href={proofs[i]!}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold underline"
                    >
                      Lihat
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td>
                  <StatusBadge status={o.status as OrderStatus} />
                </td>
                <td>
                  {o.status === "pending" && <VerifyButtons orderId={o.id} />}
                </td>
              </tr>
            ))}
            {!orders?.length && (
              <tr>
                <td
                  colSpan={8}
                  className="py-8 text-center text-muted-foreground"
                >
                  Belum ada pesanan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export async function Events({ supabase }: { supabase: SB }) {
  const { data: events } = await supabase
    .from("events")
    .select(
      "id,slug,title,description,organizer,location,starts_at,ends_at,cover_url",
    )
    .order("ends_at", { ascending: false });
  return (
    <section className="space-y-4">
      <EventsManager events={(events ?? []) as EventRow[]} />
    </section>
  );
}

export async function Candidates({
  supabase,
  eventId,
  editId,
}: {
  supabase: SB;
  eventId?: string;
  editId?: string;
}) {
  const { data: events } = await supabase
    .from("events")
    .select("id,title,ends_at")
    .order("ends_at", { ascending: false });
  const current = (events ?? []).find((e) => e.id === eventId);

  if (!current) {
    const { data: allCands } = await supabase
      .from("candidates")
      .select("event_id");
    const countOf = (id: string) =>
      (allCands ?? []).filter((c) => c.event_id === id).length;
    return (
      <section className="space-y-4">
        <Head title="Kandidat" />
        <p className="text-sm text-muted-foreground">
          Pilih event dulu untuk mengelola kandidatnya.
        </p>
        <div className="zine-card max-h-[75vh] overflow-auto">
          <table className={`${TABLE} min-w-[560px]`}>
            <thead className={THEAD}>
              <tr>
                {["Event", "Ditutup", "Kandidat", ""].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(events ?? []).map((e) => (
                <tr key={e.id}>
                  <td className="font-semibold">{e.title}</td>
                  <td>{when(e.ends_at)}</td>
                  <td className="tabular-nums">{countOf(e.id)}</td>
                  <td className="text-right">
                    <Link
                      href={`/admin/kandidat?event=${e.id}`}
                      className="zine-btn min-h-9 bg-card px-3 text-sm"
                    >
                      Kelola kandidat
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  const [{ data: cands }, { data: totals }] = await Promise.all([
    supabase
      .from("candidates")
      .select("id,event_id,number,name,tagline")
      .eq("event_id", current.id)
      .order("number"),
    supabase
      .from("candidate_totals")
      .select("candidate_id,total")
      .eq("event_id", current.id),
  ]);
  const votesOf = (id: string) =>
    (totals ?? []).find((t) => t.candidate_id === id)?.total ?? 0;
  const editing = (cands ?? []).find((c) => c.id === editId) as
    CandidateRow | undefined;
  const nextNumber = Math.max(0, ...(cands ?? []).map((c) => c.number)) + 1;
  return (
    <section className="space-y-4">
      <Link
        href="/admin/kandidat"
        className="zine-btn min-h-9 w-fit bg-card px-3 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden /> Semua event
      </Link>
      <Head title={`Kandidat · ${current.title}`} />
      {
        <>
          <CandidateForm
            key={editing?.id ?? "new"}
            eventId={current.id}
            candidate={editing}
            nextNumber={nextNumber}
          />
          <div className="zine-card overflow-auto">
            <table className={`${TABLE} min-w-[560px]`}>
              <thead className={THEAD}>
                <tr>
                  {["No.", "Nama", "Tagline", "Suara", ""].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(cands ?? []).map((c) => (
                  <tr key={c.id}>
                    <td className="font-bold">{c.number}</td>
                    <td className="font-semibold">{c.name}</td>
                    <td className="text-muted-foreground">{c.tagline}</td>
                    <td className="tabular-nums">{votesOf(c.id)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/kandidat?event=${current.id}&edit=${c.id}`}
                          className="zine-btn min-h-9 bg-card px-3 text-sm"
                        >
                          Ubah
                        </Link>
                        <CandidateDelete
                          id={c.id}
                          name={c.name}
                          votes={votesOf(c.id)}
                          eventId={current.id}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                {!cands?.length && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-muted-foreground"
                    >
                      Belum ada kandidat.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      }
    </section>
  );
}

export async function Products({
  supabase,
  editId,
}: {
  supabase: SB;
  editId?: string;
}) {
  const { data: products } = await supabase
    .from("products")
    .select("id,kind,name,description,price,vote_credit,active")
    .order("kind")
    .order("price");
  const editing = (products ?? []).find((p) => p.id === editId) as
    ProductRow | undefined;
  return (
    <section className="space-y-4">
      <Head title="Produk & paket suara" />
      <ProductForm key={editing?.id ?? "new"} product={editing} />
      <div className="zine-card overflow-auto">
        <table className={`${TABLE} min-w-[620px]`}>
          <thead className={THEAD}>
            <tr>
              {["Jenis", "Nama", "Harga", "Suara", "Status", ""].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(products ?? []).map((p) => (
              <tr key={p.id}>
                <td>{p.kind === "ballot" ? "Paket suara" : "Produk"}</td>
                <td className="font-semibold">{p.name}</td>
                <td className="tabular-nums">{rupiah(p.price)}</td>
                <td>{p.vote_credit}</td>
                <td>
                  <ProductToggle id={p.id} active={p.active} />
                </td>
                <td className="text-right">
                  <Link
                    href={`/admin/produk?edit=${p.id}`}
                    className="zine-btn min-h-9 bg-card px-3 text-sm"
                  >
                    Ubah
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
