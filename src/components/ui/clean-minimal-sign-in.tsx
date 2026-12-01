"use client";
// Based on 21st.dev @preetsuthar17/clean-minimal-sign-in; restyled to Campus Zine + wired to Supabase email auth.
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/safe-next";
import { firstError, signInSchema, signUpSchema } from "@/lib/schemas";

export function SignIn2() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next")); // no open redirect to other sites
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    params.get("error") === "link"
      ? "Tautan sudah kedaluwarsa atau sudah dipakai. Coba masuk, atau minta tautan baru."
      : "",
  );
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err = firstError(
      (mode === "up" ? signUpSchema : signInSchema).safeParse({
        email,
        password,
        name,
      }),
    );
    if (err) return setError(err);
    setError("");
    setBusy(true);
    const supabase = createClient();
    const { data, error } =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { name: name.trim() },
              emailRedirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}`,
            },
          });
    setBusy(false);
    if (error) return setError(error.message);
    if (mode === "up" && !data.session) {
      toast.success("Cek email kamu untuk konfirmasi akun.");
      return;
    }
    toast.success(
      mode === "up"
        ? "Akun dibuat! Bonus 10 suara sudah masuk."
        : "Selamat datang kembali!",
    );
    router.replace(next);
    router.refresh();
  }

  async function forgot() {
    if (!signInSchema.shape.email.safeParse(email).success)
      return setError("Isi email akunmu dulu, lalu tekan Lupa kata sandi.");
    setError("");
    setBusy(true);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/confirm?next=/reset`,
    });
    setBusy(false);
    if (error) return setError(error.message);
    toast.success("Tautan atur ulang kata sandi sudah dikirim ke email kamu.");
  }

  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center">
      <form
        onSubmit={submit}
        className="zine-card flex w-full max-w-sm flex-col items-center p-8"
      >
        <h1 className="mb-1 text-center text-2xl font-extrabold">
          {mode === "in" ? "Masuk ke AJAK·VOTE" : "Buat akun"}
        </h1>
        <p className="mb-6 text-center text-sm text-muted-foreground">
          {mode === "in"
            ? "Dukung kandidat favoritmu."
            : "Akun baru langsung dapat 10 suara gratis."}
        </p>
        <div className="flex w-full flex-col gap-3">
          {mode === "up" && (
            <label className="relative">
              <span className="sr-only">Nama</span>
              <User className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="zine-input pl-10"
                placeholder="Nama tampilan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </label>
          )}
          <label className="relative">
            <span className="sr-only">Email</span>
            <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="zine-input pl-10"
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="relative">
            <span className="sr-only">Kata sandi</span>
            <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="zine-input pl-10"
              placeholder="Kata sandi"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
            />
          </label>
          {mode === "in" && (
            <button
              type="button"
              onClick={forgot}
              disabled={busy}
              className="self-end text-xs font-semibold underline underline-offset-4"
            >
              Lupa kata sandi?
            </button>
          )}
          {params.get("confirmed") && !error && (
            <p role="status" className="text-sm font-semibold">
              Email sudah terkonfirmasi. Masuk untuk lanjut.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {error}
            </p>
          )}
        </div>
        <button
          disabled={busy}
          className="zine-btn mt-5 w-full bg-primary text-primary-foreground"
        >
          {busy
            ? "Sebentar…"
            : mode === "in"
              ? "Masuk"
              : "Daftar & ambil 10 suara"}
        </button>
        {mode === "up" && (
          // footer is hidden on /login, so legal links live here
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Dengan mendaftar kamu setuju dengan{" "}
            <a href="/syarat" className="font-semibold underline">
              Syarat
            </a>{" "}
            dan{" "}
            <a href="/privasi" className="font-semibold underline">
              Privasi
            </a>
            .
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "in" ? "up" : "in");
            setError("");
          }}
          className="mt-4 text-sm font-semibold underline underline-offset-4"
        >
          {mode === "in"
            ? "Belum punya akun? Daftar"
            : "Sudah punya akun? Masuk"}
        </button>
      </form>
    </div>
  );
}
