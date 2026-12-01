"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { firstError, proofFileSchema } from "@/lib/schemas";

export function ProofUpload({
  orderId,
  userId,
}: {
  orderId: string;
  userId: string;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload() {
    if (!file) return;
    const err = firstError(proofFileSchema.safeParse(file));
    if (err) return toast.error(err);
    setBusy(true);
    const supabase = createClient();
    const path = `${userId}/${orderId}-${Date.now()}.${file.name.split(".").pop()}`;
    const up = await supabase.storage.from("proofs").upload(path, file);
    const upd = up.error
      ? up
      : await supabase
          .from("orders")
          .update({ proof_url: path })
          .eq("id", orderId);
    setBusy(false);
    if (upd.error) return toast.error(upd.error.message);
    toast.success("Bukti terkirim. Admin akan memverifikasi.");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-foreground bg-card p-6 text-center hover:bg-muted">
        <Upload className="size-6" />
        <span className="font-semibold">
          {file ? file.name : "Pilih bukti pembayaran"}
        </span>
        <span className="text-xs text-muted-foreground">
          JPG, PNG, WEBP, atau PDF · maks 5 MB
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      <button
        disabled={!file || busy}
        onClick={upload}
        className="zine-btn w-full bg-primary text-primary-foreground"
      >
        {busy ? "Mengunggah…" : "Kirim bukti"}
      </button>
    </div>
  );
}
