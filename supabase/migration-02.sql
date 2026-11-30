-- migration-02: admin panel (A1), buyer names (A6), event covers (A3), Midtrans (B1).
-- Run once in Supabase > SQL Editor after schema.sql / grants.sql / seed.sql. Safe to re-run.

-- one place for "is the caller an admin" (security definer reads profiles without RLS recursion)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;
grant execute on function public.is_admin() to authenticated;

-- A1 · admins manage events, candidates, products through their own session
drop policy if exists "admin write events" on public.events;
create policy "admin write events" on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin write candidates" on public.candidates;
create policy "admin write candidates" on public.candidates for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin write products" on public.products;
create policy "admin write products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- public only sees active products; admins also need the inactive ones
drop policy if exists "admin read products" on public.products;
create policy "admin read products" on public.products for select to authenticated using (public.is_admin());
grant insert, update, delete on public.events, public.candidates, public.products to authenticated;

-- A6 · admins can read buyer names
drop policy if exists "admin read profiles" on public.profiles;
create policy "admin read profiles" on public.profiles for select to authenticated using (public.is_admin());

-- A3 · public cover images, only admins upload
insert into storage.buckets (id, name, public) values ('covers', 'covers', true) on conflict (id) do nothing;
drop policy if exists "admin upload covers" on storage.objects;
create policy "admin upload covers" on storage.objects for insert to authenticated with check (bucket_id = 'covers' and public.is_admin());
drop policy if exists "admin update covers" on storage.objects;
create policy "admin update covers" on storage.objects for update to authenticated using (bucket_id = 'covers' and public.is_admin());
drop policy if exists "admin delete covers" on storage.objects;
create policy "admin delete covers" on storage.objects for delete to authenticated using (bucket_id = 'covers' and public.is_admin());

-- B1 · Midtrans: remember how an order was paid; credit votes exactly once after the server verified payment
alter table public.orders add column if not exists payment_method text not null default 'qris';
alter table public.orders add column if not exists gateway_ref text;

create or replace function public.credit_paid_order(p_order uuid, p_ref text) returns boolean
language plpgsql security definer set search_path = public as $$
declare o orders; k text;
begin
  update orders set status = 'paid', verified_at = now(), payment_method = 'midtrans', gateway_ref = p_ref
    where id = p_order and status = 'pending' returning * into o;
  if not found then return false; end if; -- already paid/rejected: no double credit
  if o.vote_credit > 0 then
    select kind into k from products where id = o.product_id;
    insert into vote_ledger (user_id, delta, source, ref_id)
      values (o.user_id, o.vote_credit, case when k = 'ballot' then 'ballot_purchase' else 'product_bonus' end, o.id);
  end if;
  return true;
end $$;
-- only the server (service role, after checking Midtrans) may call this; never the browser
revoke execute on function public.credit_paid_order(uuid, text) from public, anon, authenticated;
grant execute on function public.credit_paid_order(uuid, text) to service_role;
