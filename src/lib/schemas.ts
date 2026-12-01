import { z } from "zod";

// One place for form rules + messages. Limits mirror supabase/migration-03.sql:
// the browser rejects early with a clear message, the DB still guards everything.
const name40 = z
  .string()
  .trim()
  .min(1, "Isi nama kamu.")
  .max(40, "Nama maksimal 40 karakter.");
export const passwordSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(72, "Kata sandi maksimal 72 karakter.");
const email = z.string().trim().email("Email belum valid.");

export const signInSchema = z.object({ email, password: passwordSchema });
export const signUpSchema = signInSchema.extend({ name: name40 });

export const voteSchema = (balance: number) =>
  z.object({
    amount: z
      .number()
      .int("Jumlah suara harus bilangan bulat.")
      .min(1, "Minimal 1 suara.")
      .max(balance, "Saldo suara tidak cukup."),
    message: z.string().trim().max(140, "Pesan maksimal 140 karakter."),
  });

// empty optional text → null (what the DB columns expect)
const optText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .transform((v) => v || null);
const req = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(
      min,
      min > 1 ? `${label} minimal ${min} karakter.` : `${label} wajib diisi.`,
    )
    .max(max, `${label} maksimal ${max} karakter.`);
const when = (label: string) =>
  z
    .string()
    .min(1, `Isi ${label}.`)
    .transform((v) => new Date(v))
    .refine((d) => !isNaN(+d), `${label} belum valid.`);

export const eventSchema = z
  .object({
    title: req(3, 120, "Judul"),
    slug: z
      .string()
      .max(60, "Slug maksimal 60 karakter.")
      .regex(
        /^[a-z0-9]+(-[a-z0-9]+)*$/,
        "Slug hanya huruf kecil, angka, dan tanda hubung.",
      ),
    description: optText(500, "Deskripsi"),
    organizer: optText(80, "Penyelenggara"),
    location: optText(80, "Lokasi"),
    starts_at: when("waktu buka"),
    ends_at: when("waktu tutup"),
  })
  .refine((e) => e.ends_at > e.starts_at, {
    message: "Waktu tutup harus setelah waktu buka.",
    path: ["ends_at"],
  });

export const candidateSchema = z.object({
  number: z.coerce
    .number()
    .int("Nomor harus bilangan bulat.")
    .min(1, "Nomor minimal 1.")
    .max(999, "Nomor maksimal 999."),
  name: req(1, 80, "Nama kandidat"),
  tagline: optText(120, "Tagline"),
});

export const productSchema = z.object({
  kind: z.enum(["ballot", "product"]),
  name: req(1, 80, "Nama produk"),
  description: optText(200, "Deskripsi"),
  price: z.coerce
    .number()
    .int("Harga harus bilangan bulat.")
    .min(1, "Harga harus lebih dari 0.")
    .max(10_000_000, "Harga maksimal Rp10.000.000."),
  vote_credit: z.coerce
    .number()
    .int("Suara harus bilangan bulat.")
    .min(0, "Suara tidak boleh negatif.")
    .max(10_000, "Suara maksimal 10.000."),
});

const fileSchema = (types: string[], mb: number, label: string) =>
  z
    .custom<File>(
      (f) => typeof File !== "undefined" && f instanceof File,
      `Pilih file ${label.toLowerCase()}.`,
    )
    .refine(
      (f) => types.includes(f.type),
      `${label} harus ${types.map((t) => t.split("/")[1].toUpperCase()).join("/")}.`,
    )
    .refine((f) => f.size <= mb * 1024 * 1024, `${label} maksimal ${mb} MB.`);
export const proofFileSchema = fileSchema(
  ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  5,
  "Bukti bayar",
);
export const coverFileSchema = fileSchema(
  ["image/jpeg", "image/png", "image/webp"],
  3,
  "Cover",
);

export function firstError(r: {
  success: boolean;
  error?: z.ZodError;
}): string | null {
  return r.success
    ? null
    : (r.error?.issues[0]?.message ?? "Data belum valid.");
}
