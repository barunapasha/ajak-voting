export const metadata = { title: "Privasi · AJAK·VOTE" };

export default function PrivasiPage() {
  return (
    <article className="zine-card mx-auto max-w-[68ch] space-y-5 p-6 md:p-10 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold">
      <h1 className="text-4xl font-extrabold">Kebijakan privasi</h1>
      <p className="text-muted-foreground">
        Data apa yang kami simpan dan siapa yang bisa melihatnya.
      </p>
      <h2>Yang kami simpan</h2>
      <p>
        Email dan kata sandi (dikelola Supabase Auth, kata sandi tidak bisa kami
        baca), nama tampilan, riwayat suara, pesanan, dan file bukti pembayaran.
      </p>
      <h2>Yang tampil publik</h2>
      <p>
        Nama tampilan, jumlah suara, dan pesan dukungan yang kamu kirim ke
        kandidat. Email dan riwayat pesananmu tidak pernah ditampilkan ke
        pengguna lain.
      </p>
      <h2>Bukti pembayaran</h2>
      <p>
        Disimpan di penyimpanan privat. Hanya kamu dan admin yang bisa
        membukanya, lewat tautan sementara yang kedaluwarsa dalam 10 menit.
      </p>
    </article>
  );
}
