-- Demo events for the homepage showcase. Safe to re-run: existing slugs and candidates are skipped.
insert into public.events (slug, title, description, organizer, location, starts_at, ends_at) values
  ('futsal-antar-fakultas-2026', 'Futsal Antar Fakultas 2026', 'Pilih tim futsal favorit.', 'BEM Universitas', 'Surabaya', now() - interval '2 day', '2026-12-18 20:00+07'),
  ('lomba-fotografi-kampus-2026', 'Lomba Fotografi Kampus 2026', 'Vote foto terbaik bertema kota.', 'UKM Fotografi', 'Surabaya', now() - interval '2 day', '2026-12-15 21:00+07'),
  ('stand-up-campus-night-2026', 'Stand Up Campus Night 2026', 'Komika kampus paling lucu.', 'Komunitas Stand Up', 'Sidoarjo', now() - interval '2 day', '2026-12-22 22:00+07'),
  ('dance-cover-competition-2026', 'Dance Cover Competition 2026', 'Dukung tim dance cover jagoanmu.', 'UKM Tari', 'Surabaya', now() - interval '2 day', '2026-12-27 21:00+07'),
  ('debat-mahasiswa-jatim-2026', 'Debat Mahasiswa Jatim 2026', 'Tim debat dengan argumen paling tajam.', 'Forum Debat Jatim', 'Malang', now() - interval '3 day', '2026-12-14 19:00+07'),
  ('akustik-senja-2026', 'Akustik Senja 2026', 'Penampil akustik favorit di taman kampus.', 'UKM Musik', 'Surabaya', now() - interval '1 day', '2026-12-19 21:00+07'),
  ('esports-mobile-cup-2026', 'Esports Mobile Cup 2026', 'Tim esports kampus terbaik.', 'Komunitas Gamer Kampus', 'Gresik', now() - interval '1 day', '2026-12-21 22:00+07'),
  ('duta-lingkungan-2026', 'Duta Lingkungan Kampus 2026', 'Kandidat dengan aksi hijau paling nyata.', 'Mapala Kampus', 'Surabaya', now() - interval '4 day', '2026-12-16 20:00+07'),
  ('short-film-festival-2026', 'Short Film Festival 2026', 'Film pendek mahasiswa terfavorit.', 'Sinema Kampus', 'Surabaya', now() - interval '1 day', '2026-12-28 21:00+07'),
  ('mural-kampus-2026', 'Mural Kampus 2026', 'Desain mural pilihan untuk dinding kampus.', 'UKM Seni Rupa', 'Sidoarjo', now() - interval '2 day', '2026-12-24 20:00+07'),
  ('band-kampus-oktober-2026', 'Band Kampus Oktober 2026', 'Edisi Oktober, sudah selesai.', 'Komunitas Musik', 'Surabaya', '2026-10-01 08:00+07', '2026-10-31 21:00+07'),
  ('karaoke-battle-2026', 'Karaoke Battle 2026', 'Penyanyi karaoke terbaik, sudah selesai.', 'Himpunan Mahasiswa', 'Surabaya', '2026-11-01 08:00+07', '2026-11-20 21:00+07')
on conflict (slug) do nothing;

insert into public.candidates (event_id, number, name, tagline)
select e.id, c.num, c.name, c.tag from public.events e
join (values
  ('futsal-antar-fakultas-2026', 1, 'FT United', 'Teknik nggak cuma hitung'),
  ('futsal-antar-fakultas-2026', 2, 'FEB Rangers', 'Untung terus di lapangan'),
  ('futsal-antar-fakultas-2026', 3, 'FISIP Squad', 'Main bareng, menang bareng'),
  ('lomba-fotografi-kampus-2026', 1, 'Senja di Kenjeran', 'Karya Aldi'),
  ('lomba-fotografi-kampus-2026', 2, 'Pasar Pabean Pagi', 'Karya Nisa'),
  ('lomba-fotografi-kampus-2026', 3, 'Hujan di Tunjungan', 'Karya Bayu'),
  ('stand-up-campus-night-2026', 1, 'Rizal', 'Anak kos garis keras'),
  ('stand-up-campus-night-2026', 2, 'Tika', 'Mahasiswa tingkat akhir'),
  ('dance-cover-competition-2026', 1, 'Nova Crew', 'K-pop cover'),
  ('dance-cover-competition-2026', 2, 'Gen Z Move', 'Hip hop cover'),
  ('dance-cover-competition-2026', 3, 'Ritme', 'Tradisional modern'),
  ('debat-mahasiswa-jatim-2026', 1, 'Tim Logika', 'Data dulu, opini kemudian'),
  ('debat-mahasiswa-jatim-2026', 2, 'Tim Retorika', 'Kata yang menggerakkan'),
  ('akustik-senja-2026', 1, 'Dua Gitar', 'Folk dan kopi'),
  ('akustik-senja-2026', 2, 'Raisa KW', 'Pop mellow'),
  ('akustik-senja-2026', 3, 'Kentrung Kampus', 'Keroncong modern'),
  ('esports-mobile-cup-2026', 1, 'Lab Kom Esports', 'Main rapi'),
  ('esports-mobile-cup-2026', 2, 'Kantin Gaming', 'Push rank sampai subuh'),
  ('duta-lingkungan-2026', 1, 'Andini', 'Kampus bebas plastik'),
  ('duta-lingkungan-2026', 2, 'Reza', 'Seribu pohon untuk kampus'),
  ('short-film-festival-2026', 1, 'Pulang', 'Drama keluarga'),
  ('short-film-festival-2026', 2, 'Tugas Akhir', 'Komedi kampus'),
  ('short-film-festival-2026', 3, 'Kos 24 Jam', 'Horor ringan'),
  ('mural-kampus-2026', 1, 'Akar', 'Tema lingkungan'),
  ('mural-kampus-2026', 2, 'Arek Suroboyo', 'Tema kota'),
  ('band-kampus-oktober-2026', 1, 'The Kosan', 'Pop punk'),
  ('band-kampus-oktober-2026', 2, 'Lantai Tiga', 'Indie rock'),
  ('karaoke-battle-2026', 1, 'Mira', 'Dangdut koplo'),
  ('karaoke-battle-2026', 2, 'Doni', 'Ballad 90an')
) as c(slug, num, name, tag) on c.slug = e.slug
where not exists (select 1 from public.candidates x where x.event_id = e.id and x.number = c.num);

-- When real cover photos are in /public/events/<slug>.jpg, point events at them (drawn posters are used until then):
-- update public.events set cover_url = '/events/' || slug || '.jpg' where slug = '<slug>';
