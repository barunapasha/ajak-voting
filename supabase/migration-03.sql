-- migration-03: DB-side validation matching src/lib/schemas.ts (zod). Safe to re-run.
-- Run once in Supabase → SQL Editor after migration-02.

-- signup name: trim + clamp to 40 so a long name never blocks account creation
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)), 40));
  insert into vote_ledger (user_id, delta, source) values (new.id, 10, 'registration_bonus');
  return new;
end $$;

-- clamp existing rows first so the constraints below can be added
update public.profiles set name = left(trim(name), 40) where char_length(name) > 40 or name <> trim(name);

alter table public.profiles drop constraint if exists profiles_name_len;
alter table public.profiles add constraint profiles_name_len check (char_length(trim(name)) between 1 and 40);

-- events
alter table public.events drop constraint if exists events_title_len;
alter table public.events add constraint events_title_len check (char_length(trim(title)) between 3 and 120);
alter table public.events drop constraint if exists events_slug_format;
alter table public.events add constraint events_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60);
alter table public.events drop constraint if exists events_text_len;
alter table public.events add constraint events_text_len check (
  coalesce(char_length(description), 0) <= 500 and coalesce(char_length(organizer), 0) <= 80 and coalesce(char_length(location), 0) <= 80);
alter table public.events drop constraint if exists events_dates;
alter table public.events add constraint events_dates check (ends_at > starts_at);

-- candidates (unique number per event; fails if duplicates already exist — fix those rows first)
alter table public.candidates drop constraint if exists candidates_number_range;
alter table public.candidates add constraint candidates_number_range check (number between 1 and 999);
alter table public.candidates drop constraint if exists candidates_text_len;
alter table public.candidates add constraint candidates_text_len check (
  char_length(trim(name)) between 1 and 80 and coalesce(char_length(tagline), 0) <= 120);
alter table public.candidates drop constraint if exists candidates_event_number_key;
alter table public.candidates add constraint candidates_event_number_key unique (event_id, number);

-- products
alter table public.products drop constraint if exists products_text_len;
alter table public.products add constraint products_text_len check (
  char_length(trim(name)) between 1 and 80 and coalesce(char_length(description), 0) <= 200);
alter table public.products drop constraint if exists products_caps;
alter table public.products add constraint products_caps check (price <= 10000000 and vote_credit <= 10000);

-- storage: Supabase enforces type + size on upload, so a crafted request can't skip the browser check
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] where id = 'proofs';
update storage.buckets set file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'] where id = 'covers';
