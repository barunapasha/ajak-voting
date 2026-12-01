export const metadata = { title: "Syarat · AJAK·VOTE" };

export default function SyaratPage() {
  return (
    <article className="zine-card mx-auto max-w-[68ch] space-y-5 p-6 md:p-10 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold">
      <h1 className="text-4xl font-extrabold">Syarat penggunaan</h1>
      <p className="text-muted-foreground">
        Berlaku untuk prototipe fitur voting AJAK MAIN ini.
      </p>
      <h2>Suara</h2>
      <p>
        Suara didapat dari bonus akun baru (10 suara), pembelian paket suara,
        atau bonus pembelian produk. Suara berlaku untuk semua event dan tidak
        bisa diuangkan atau dipindahkan ke akun lain.
      </p>
      <h2>Pembayaran</h2>
      <p>
        Bayar dengan nominal tepat termasuk kode unik, lalu unggah bukti. Admin
        memverifikasi secara manual. Pesanan dengan bukti yang tidak sesuai akan
        ditolak dan suara tidak dikreditkan. Di prototipe ini QRIS masih demo,
        jadi jangan melakukan transfer sungguhan.
      </p>
      <h2>Voting</h2>
      <p>
        Suara yang sudah dikirim ke kandidat tidak bisa ditarik kembali. Pesan
        dukungan tampil publik bersama nama tampilanmu, jadi tulis dengan sopan.
        Penyelenggara boleh menghapus pesan yang menyinggung.
      </p>
    </article>
  );
}
