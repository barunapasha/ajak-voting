-- Demo data. Run after schema.sql.
insert into public.events (slug, title, description, organizer, location, starts_at, ends_at) values
  ('duta-kampus-2026', 'Duta Kampus Surabaya 2026', 'Pilih duta kampus favoritmu.', 'Inlife Surabaya', 'Surabaya', now() - interval '1 day', '2026-12-12 23:59+07'),
  ('band-kampus-2026', 'Festival Band Kampus 2026', 'Dukung band kampus jagoanmu.', 'Komunitas Musik', 'Surabaya', now() - interval '1 day', '2026-12-20 23:59+07');

insert into public.candidates (event_id, number, name, tagline)
select e.id, c.num, c.name, c.tag from public.events e
join (values
  ('duta-kampus-2026', 1, 'Raka Pratama', 'Kampus hijau, kampus kita'),
  ('duta-kampus-2026', 2, 'Salsa Ramadhani', 'Suara mahasiswa, aksi nyata'),
  ('duta-kampus-2026', 3, 'Dimas Aditya', 'Kreatif tanpa batas'),
  ('duta-kampus-2026', 4, 'Nadia Putri', 'Bersama lebih kuat'),
  ('band-kampus-2026', 1, 'Senja Akustik', 'Folk dari lantai 3'),
  ('band-kampus-2026', 2, 'Distorsi FT', 'Rock teknik'),
  ('band-kampus-2026', 3, 'Kopi Pagi', 'Pop santai')
) as c(slug, num, name, tag) on c.slug = e.slug;

insert into public.products (kind, name, description, price, vote_credit) values
  ('ballot', 'Paket 10 Suara', 'Paket suara hemat.', 10000, 10),
  ('ballot', 'Paket 55 Suara', 'Bonus 5 suara.', 50000, 55),
  ('ballot', 'Paket 120 Suara', 'Bonus 20 suara.', 100000, 120),
  ('product', 'Paket Kuota 3 GB', 'Kuota Telkomsel 3 GB, 30 hari. Bonus suara.', 25000, 5),
  ('product', 'Paket Kuota 10 GB', 'Kuota Telkomsel 10 GB, 30 hari. Bonus suara.', 60000, 15),
  ('product', 'Kartu Perdana Telkomsel', 'Kartu perdana + kuota awal. Bonus suara.', 35000, 8);

-- After you sign up in the app, make yourself admin:
-- update public.profiles set is_admin = true where id = (select id from auth.users where email = 'YOUR_EMAIL');
