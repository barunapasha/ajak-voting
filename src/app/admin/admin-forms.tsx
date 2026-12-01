"use client";
// Admin writes go through the admin's own session; RLS (migration-02 is_admin policies) decides what's allowed.
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  candidateSchema,
  coverFileSchema,
  eventSchema,
  firstError,
  productSchema,
} from "@/lib/schemas";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
// <input type="datetime-local"> works in the browser's local time; DB stores UTC
const toLocalInput = (iso?: string | null) =>
  iso
    ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 6e4)
        .toISOString()
        .slice(0, 16)
    : "";
const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <label className="flex flex-col gap-1 text-sm font-bold">
    {label}
    {children}
  </label>
);

// constraint names from schema.sql / migration-03
const dbMessage = (m: string) =>
  m.includes("events_slug_key")
    ? "Slug sudah dipakai event lain."
    : m.includes("candidates_event_number_key")
      ? "Nomor kandidat sudah dipakai di event ini."
      : m.includes("violates check constraint")
        ? "Data tidak sesuai aturan (panjang teks, tanggal, atau batas angka)."
        : m;

function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function run(
    fn: () => PromiseLike<{ error: { message: string } | null }>,
    ok: string,
    after?: string,
    onOk?: () => void,
  ) {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) return toast.error(dbMessage(error.message));
    toast.success(ok);
    onOk?.();
    if (after) router.push(after);
    router.refresh();
  }
  return { busy, run };
}

export type EventRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  organizer: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string;
  cover_url: string | null;
};

export function EventForm({
  event,
  onDone,
}: {
  event?: EventRow;
  onDone: () => void;
}) {
  const { busy, run } = useSave();
  const [title, setTitle] = useState(event?.title ?? "");
  const [slug, setSlug] = useState(event?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!event);
  const [cover, setCover] = useState<File | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const v = eventSchema.safeParse({ ...f, title, slug });
    const err =
      firstError(v) ??
      (cover ? firstError(coverFileSchema.safeParse(cover)) : null);
    if (err || !v.success) return toast.error(err);
    const { starts_at, ends_at, ...fields } = v.data;
    await run(
      async () => {
        const supabase = createClient();
        let cover_url = event?.cover_url ?? null;
        if (cover) {
          const path = `${slug}-${Date.now()}.${cover.name.split(".").pop()}`;
          const up = await supabase.storage
            .from("covers")
            .upload(path, cover, { contentType: cover.type });
          if (up.error) return { error: up.error };
          cover_url = supabase.storage.from("covers").getPublicUrl(path)
            .data.publicUrl;
        }
        const row = {
          ...fields,
          starts_at: starts_at.toISOString(),
          ends_at: ends_at.toISOString(),
          cover_url,
        };
        return event
          ? supabase.from("events").update(row).eq("id", event.id)
          : supabase.from("events").insert(row);
      },
      event ? "Event diperbarui." : "Event dibuat.",
      undefined,
      onDone,
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <h2
        id="event-dialog-title"
        className="text-xl font-extrabold md:col-span-2"
      >
        {event ? `Ubah: ${event.title}` : "Buat event baru"}
      </h2>
      <Field label="Judul">
        <input
          className="zine-input"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          required
        />
      </Field>
      <Field label="Slug (alamat /voting/…)">
        <input
          className="zine-input"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(slugify(e.target.value));
          }}
          required
        />
      </Field>
      <Field label="Penyelenggara">
        <input
          name="organizer"
          className="zine-input"
          defaultValue={event?.organizer ?? ""}
        />
      </Field>
      <Field label="Lokasi">
        <input
          name="location"
          className="zine-input"
          defaultValue={event?.location ?? ""}
        />
      </Field>
      <Field label="Dibuka">
        <input
          name="starts_at"
          type="datetime-local"
          className="zine-input"
          defaultValue={
            toLocalInput(event?.starts_at) ||
            toLocalInput(new Date().toISOString())
          }
          required
        />
      </Field>
      <Field label="Ditutup">
        <input
          name="ends_at"
          type="datetime-local"
          className="zine-input"
          defaultValue={toLocalInput(event?.ends_at)}
          required
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Deskripsi">
          <textarea
            name="description"
            rows={2}
            className="zine-input"
            defaultValue={event?.description ?? ""}
          />
        </Field>
      </div>
      <Field
        label={
          event?.cover_url
            ? "Ganti cover (opsional)"
            : "Cover (gambar, maks 3 MB)"
        }
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="zine-input"
          onChange={(e) => setCover(e.target.files?.[0] ?? null)}
        />
      </Field>
      <div className="flex items-end justify-end gap-2">
        <button type="button" onClick={onDone} className="zine-btn bg-card">
          Batal
        </button>
        <button
          disabled={busy}
          className="zine-btn bg-primary text-primary-foreground"
        >
          {busy ? "Menyimpan…" : event ? "Simpan perubahan" : "Buat event"}
        </button>
      </div>
    </form>
  );
}

// native <dialog>: built-in focus trap, Esc to close, top layer
export function EventsManager({ events }: { events: EventRow[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<EventRow | "new" | null>(null);
  const open = (e: EventRow | "new") => {
    setEditing(e);
    requestAnimationFrame(() => dialog.current?.showModal());
  };
  const close = () => {
    dialog.current?.close();
    setEditing(null);
  };
  const when = (d: string) =>
    new Date(d).toLocaleString("id-ID", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    });
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Event</h1>
        <button
          onClick={() => open("new")}
          className="zine-btn bg-primary text-primary-foreground"
        >
          + Buat event baru
        </button>
      </div>
      <div className="zine-card max-h-[75vh] overflow-auto">
        <table className="w-full min-w-[720px] text-left text-sm [&_tbody_tr:nth-child(even)]:bg-muted/50 [&_td]:px-4 [&_td]:py-2.5 [&_th]:px-4 [&_th]:py-2.5">
          <thead className="sticky top-0 border-b border-border bg-card text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              {["Cover", "Event", "Dibuka", "Ditutup", ""].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td>
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded cover */}
                  {e.cover_url ? (
                    <img
                      src={e.cover_url}
                      alt=""
                      className="h-12 w-10 rounded border border-border object-cover"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      poster otomatis
                    </span>
                  )}
                </td>
                <td>
                  <b>{e.title}</b>
                  <span className="block text-xs text-muted-foreground">
                    /voting/{e.slug}
                  </span>
                </td>
                <td>{when(e.starts_at)}</td>
                <td>{when(e.ends_at)}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => open(e)}
                      className="zine-btn min-h-9 bg-card px-3 text-sm"
                    >
                      Ubah
                    </button>
                    <Link
                      href={`/admin/kandidat?event=${e.id}`}
                      className="zine-btn min-h-9 bg-card px-3 text-sm"
                    >
                      Kandidat
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {!events.length && (
              <tr>
                <td
                  colSpan={5}
                  className="py-8 text-center text-muted-foreground"
                >
                  Belum ada event. Buat yang pertama.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <dialog
        ref={dialog}
        onClose={() => setEditing(null)}
        aria-labelledby="event-dialog-title"
        className="m-auto w-[min(100%-2rem,44rem)] rounded-xl border border-border bg-card p-6 text-foreground backdrop:bg-black/40"
      >
        {editing && (
          <EventForm
            key={editing === "new" ? "new" : editing.id}
            event={editing === "new" ? undefined : editing}
            onDone={close}
          />
        )}
      </dialog>
    </>
  );
}

export type CandidateRow = {
  id: string;
  event_id: string;
  number: number;
  name: string;
  tagline: string | null;
};

export function CandidateForm({
  eventId,
  candidate,
  nextNumber,
}: {
  eventId: string;
  candidate?: CandidateRow;
  nextNumber: number;
}) {
  const { busy, run } = useSave();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = candidateSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!v.success) return toast.error(firstError(v));
    const row = { ...v.data, event_id: eventId };
    await run(
      () =>
        candidate
          ? createClient().from("candidates").update(row).eq("id", candidate.id)
          : createClient().from("candidates").insert(row),
      candidate ? "Kandidat diperbarui." : "Kandidat ditambahkan.",
      `/admin/kandidat?event=${eventId}`,
    );
    if (!candidate) form.reset();
  }
  return (
    <form
      onSubmit={submit}
      className="zine-card grid gap-4 p-5 md:grid-cols-[100px_1fr_1fr_auto] md:items-end"
    >
      <Field label="No.">
        <input
          name="number"
          type="number"
          min={1}
          className="zine-input"
          defaultValue={candidate?.number ?? nextNumber}
          required
        />
      </Field>
      <Field label="Nama">
        <input
          name="name"
          className="zine-input"
          defaultValue={candidate?.name ?? ""}
          required
        />
      </Field>
      <Field label="Tagline">
        <input
          name="tagline"
          className="zine-input"
          defaultValue={candidate?.tagline ?? ""}
        />
      </Field>
      <button
        disabled={busy}
        className="zine-btn bg-primary text-primary-foreground"
      >
        {candidate ? "Simpan" : "Tambah"}
      </button>
    </form>
  );
}

// only candidates with 0 votes: deleting one cascades to its votes and would erase paid votes
export function CandidateDelete({
  id,
  name,
  votes,
  eventId,
}: {
  id: string;
  name: string;
  votes: number;
  eventId: string;
}) {
  const { busy, run } = useSave();
  if (votes > 0)
    return (
      <span
        className="text-xs font-semibold text-muted-foreground"
        title="Kandidat yang sudah punya suara tidak bisa dihapus"
      >
        Terkunci ({votes} suara)
      </span>
    );
  return (
    <button
      disabled={busy}
      onClick={() =>
        confirm(`Hapus kandidat ${name}?`) &&
        run(
          () => createClient().from("candidates").delete().eq("id", id),
          "Kandidat dihapus.",
          `/admin/kandidat?event=${eventId}`,
        )
      }
      className="zine-btn min-h-9 bg-card px-3 text-sm text-destructive"
    >
      Hapus
    </button>
  );
}

export type ProductRow = {
  id: string;
  kind: "ballot" | "product";
  name: string;
  description: string | null;
  price: number;
  vote_credit: number;
  active: boolean;
};

export function ProductForm({ product }: { product?: ProductRow }) {
  const { busy, run } = useSave();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = productSchema.safeParse(
      Object.fromEntries(new FormData(e.currentTarget)),
    );
    if (!v.success) return toast.error(firstError(v));
    const row = v.data;
    await run(
      () =>
        product
          ? createClient().from("products").update(row).eq("id", product.id)
          : createClient().from("products").insert(row),
      product ? "Produk diperbarui." : "Produk ditambahkan.",
      "/admin/produk",
    );
  }
  return (
    <form
      onSubmit={submit}
      className="zine-card grid gap-4 p-5 md:grid-cols-2 md:p-6"
    >
      <h2 className="text-xl font-extrabold md:col-span-2">
        {product ? `Ubah: ${product.name}` : "Produk / paket baru"}
      </h2>
      <Field label="Jenis">
        <select
          name="kind"
          className="zine-input"
          defaultValue={product?.kind ?? "ballot"}
        >
          <option value="ballot">Paket suara</option>
          <option value="product">Produk (bonus suara)</option>
        </select>
      </Field>
      <Field label="Nama">
        <input
          name="name"
          className="zine-input"
          defaultValue={product?.name ?? ""}
          required
        />
      </Field>
      <Field label="Harga (Rp)">
        <input
          name="price"
          type="number"
          min={1}
          className="zine-input"
          defaultValue={product?.price ?? ""}
          required
        />
      </Field>
      <Field label="Suara yang didapat">
        <input
          name="vote_credit"
          type="number"
          min={0}
          className="zine-input"
          defaultValue={product?.vote_credit ?? ""}
          required
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Deskripsi">
          <input
            name="description"
            className="zine-input"
            defaultValue={product?.description ?? ""}
          />
        </Field>
      </div>
      <div className="flex justify-end gap-2 md:col-span-2">
        {product && (
          <a href="/admin/produk" className="zine-btn bg-card">
            Batal
          </a>
        )}
        <button
          disabled={busy}
          className="zine-btn bg-primary text-primary-foreground"
        >
          {busy ? "Menyimpan…" : product ? "Simpan perubahan" : "Tambah produk"}
        </button>
      </div>
    </form>
  );
}

// products are switched off, never deleted: past orders reference them
export function ProductToggle({ id, active }: { id: string; active: boolean }) {
  const { busy, run } = useSave();
  return (
    <button
      disabled={busy}
      onClick={() =>
        run(
          () =>
            createClient()
              .from("products")
              .update({ active: !active })
              .eq("id", id),
          active ? "Produk dinonaktifkan." : "Produk diaktifkan.",
        )
      }
      className={`sticker min-h-9 px-3 ${active ? "bg-mint" : "bg-muted"}`}
      aria-pressed={active}
    >
      {active ? "Aktif" : "Nonaktif"}
    </button>
  );
}
