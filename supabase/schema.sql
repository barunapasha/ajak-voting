-- AJAK MAIN paid voting. Paste whole file into Supabase > SQL Editor > Run.
-- Votes live in a ledger (same model as ajakmain: registration_bonus +10 ...).
-- New sources: ballot_purchase, product_bonus. Spending goes through cast_vote() only.

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Member',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  organizer text,
  location text,
  cover_url text,
  starts_at timestamptz not null,
  ends_at timestamptz not null
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  number int not null,
  name text not null,
  tagline text,
  photo_url text
);

-- ballot packages and marketplace products share one table; vote_credit = votes granted per unit
create table public.products (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('ballot', 'product')),
  name text not null,
  description text,
  image_url text,
  price int not null check (price > 0),
  vote_credit int not null default 0 check (vote_credit >= 0),
  active boolean not null default true
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  product_id uuid not null references public.products,
  qty int not null check (qty between 1 and 100),
  amount int not null,          -- price*qty + unique_code (QRIS exact amount, like ajakmain)
  unique_code int not null,
  vote_credit int not null,     -- snapshot at purchase time
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  proof_url text,
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create table public.vote_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  delta int not null,
  source text not null check (source in ('registration_bonus', 'ballot_purchase', 'product_bonus', 'vote_spent')),
  ref_id uuid,
  created_at timestamptz not null default now()
);
create index on public.vote_ledger (user_id);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  event_id uuid not null references public.events on delete cascade,
  candidate_id uuid not null references public.candidates on delete cascade,
  amount int not null check (amount > 0),
  message text check (char_length(message) <= 140),
  created_at timestamptz not null default now()
);
create index on public.votes (event_id, created_at desc);

-- ---------- read models ----------
create view public.candidate_totals as
  select c.id as candidate_id, c.event_id, coalesce(sum(v.amount), 0)::int as total
  from public.candidates c left join public.votes v on v.candidate_id = c.id
  group by c.id;

create view public.vote_feed as
  select v.id, v.event_id, v.candidate_id, v.amount, v.message, v.created_at, p.name as supporter
  from public.votes v join public.profiles p on p.id = v.user_id;

create view public.top_supporters as
  select v.event_id, p.name as supporter, sum(v.amount)::int as total
  from public.votes v join public.profiles p on p.id = v.user_id
  group by v.event_id, p.id, p.name;

create view public.my_balance with (security_invoker = true) as
  select user_id, coalesce(sum(delta), 0)::int as balance
  from public.vote_ledger group by user_id;

-- ---------- signup: profile + 10 vote bonus (mirrors ajakmain) ----------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  insert into vote_ledger (user_id, delta, source) values (new.id, 10, 'registration_bonus');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RPCs (all writes go through these) ----------
create function public.create_order(p_product uuid, p_qty int) returns public.orders
language plpgsql security definer set search_path = public as $$
declare pr products; o orders; code int := 1 + floor(random() * 999)::int;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select * into pr from products where id = p_product and active;
  if not found then raise exception 'product not found'; end if;
  insert into orders (user_id, product_id, qty, amount, unique_code, vote_credit)
    values (auth.uid(), pr.id, p_qty, pr.price * p_qty + code, code, pr.vote_credit * p_qty)
    returning * into o;
  return o;
end $$;

-- admin approves/rejects; credits votes exactly once (only from pending)
create function public.verify_order(p_order uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare o orders; k text;
begin
  if not coalesce((select is_admin from profiles where id = auth.uid()), false) then raise exception 'admin only'; end if;
  update orders set status = case when p_approve then 'paid' else 'rejected' end, verified_at = now()
    where id = p_order and status = 'pending' returning * into o;
  if not found then raise exception 'order not pending'; end if;
  if p_approve and o.vote_credit > 0 then
    select kind into k from products where id = o.product_id;
    insert into vote_ledger (user_id, delta, source, ref_id)
      values (o.user_id, o.vote_credit, case when k = 'ballot' then 'ballot_purchase' else 'product_bonus' end, o.id);
  end if;
end $$;

-- spend votes: row lock on profile serialises concurrent spends, so balance can't go negative
create function public.cast_vote(p_candidate uuid, p_amount int, p_message text default null) returns int
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); ev events; bal int;
begin
  if uid is null then raise exception 'login required'; end if;
  if p_amount is null or p_amount < 1 then raise exception 'invalid amount'; end if;
  select e.* into ev from events e join candidates c on c.event_id = e.id where c.id = p_candidate;
  if not found then raise exception 'candidate not found'; end if;
  if now() not between ev.starts_at and ev.ends_at then raise exception 'voting closed'; end if;
  perform 1 from profiles where id = uid for update;
  select coalesce(sum(delta), 0) into bal from vote_ledger where user_id = uid;
  if bal < p_amount then raise exception 'saldo suara tidak cukup'; end if;
  insert into votes (user_id, event_id, candidate_id, amount, message)
    values (uid, ev.id, p_candidate, p_amount, nullif(trim(p_message), ''));
  insert into vote_ledger (user_id, delta, source, ref_id) values (uid, -p_amount, 'vote_spent', p_candidate);
  return bal - p_amount;
end $$;

-- ---------- RLS: public reads, own rows, no direct writes ----------
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.candidates enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.vote_ledger enable row level security;
alter table public.votes enable row level security;

create policy "own profile" on public.profiles for select using (id = auth.uid());
create policy "public events" on public.events for select using (true);
create policy "public candidates" on public.candidates for select using (true);
create policy "public products" on public.products for select using (active);
create policy "public votes" on public.votes for select using (true);
create policy "own ledger" on public.vote_ledger for select using (user_id = auth.uid());
create policy "own or admin orders" on public.orders for select
  using (user_id = auth.uid() or exists (select 1 from public.profiles where id = auth.uid() and is_admin));
-- buyer attaches payment proof to own pending order
create policy "own pending proof" on public.orders for update
  using (user_id = auth.uid() and status = 'pending') with check (user_id = auth.uid() and status = 'pending');

revoke update on public.orders from anon, authenticated;
grant update (proof_url) on public.orders to authenticated;
revoke execute on function public.verify_order, public.cast_vote, public.create_order from public, anon;
grant execute on function public.verify_order, public.cast_vote, public.create_order to authenticated;

-- live feed + leaderboard
alter publication supabase_realtime add table public.votes;

-- payment proofs bucket (private; owner uploads into <uid>/...)
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', false);
create policy "upload own proof" on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read own or admin proof" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and ((storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles where id = auth.uid() and is_admin)));
