import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-display text-8xl font-extrabold leading-none text-primary">
        404
      </p>
      <h1 className="mt-4 text-4xl font-extrabold">
        Halaman ini nggak ada di arena.
      </h1>
      <p className="mt-2 text-muted-foreground">
        Mungkin event-nya sudah dipindah, atau tautannya salah ketik.
      </p>
      <Link
        href="/"
        className="zine-btn mt-6 bg-primary text-primary-foreground"
      >
        Kembali ke voting
      </Link>
    </div>
  );
}
