"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { firstError, passwordSchema } from "@/lib/schemas";

// Landing page for the "Lupa kata sandi" email link: the link signs the user in, then they pick a new password.
export default function ResetPage() {
  const router = useRouter();
  const [ready, setReady] = useState<"wait" | "ok" | "bad">("wait");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const code = new URL(location.href).searchParams.get("code");
      const { data } = await supabase.auth.getSession();
      if (!data.session && code)
        await supabase.auth.exchangeCodeForSession(code);
      const { data: after } = await supabase.auth.getSession();
      setReady(after.session ? "ok" : "bad");
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const err = firstError(passwordSchema.safeParse(password));
    if (err) return setError(err);
    setError("");
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    toast.success("Kata sandi baru tersimpan.");
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <form
        onSubmit={save}
        className="zine-card flex w-full max-w-sm flex-col p-8"
      >
        <h1 className="text-center text-2xl font-extrabold">
          Atur ulang kata sandi
        </h1>
        {ready === "wait" && (
          <p className="mt-4 text-center text-muted-foreground">
            Memeriksa tautan…
          </p>
        )}
        {ready === "bad" && (
          <p className="mt-4 text-center text-muted-foreground">
            Tautan ini sudah kedaluwarsa atau tidak valid. Minta tautan baru
            dari halaman{" "}
            <a href="/login" className="font-bold underline">
              Masuk
            </a>
            .
          </p>
        )}
        {ready === "ok" && (
          <>
            <label className="relative mt-6">
              <span className="sr-only">Kata sandi baru</span>
              <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="zine-input pl-10"
                type="password"
                placeholder="Kata sandi baru"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <p
                role="alert"
                className="mt-3 text-sm font-semibold text-destructive"
              >
                {error}
              </p>
            )}
            <button
              disabled={busy}
              className="zine-btn mt-5 w-full bg-primary text-primary-foreground"
            >
              {busy ? "Menyimpan…" : "Simpan kata sandi"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
