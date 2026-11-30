-- Run once after schema.sql. New Supabase projects don't auto-grant table access to API roles; RLS still filters rows.
grant usage on schema public to anon, authenticated;
grant select on public.events, public.candidates, public.products, public.votes,
  public.candidate_totals, public.vote_feed, public.top_supporters to anon, authenticated;
grant select on public.profiles, public.orders, public.vote_ledger, public.my_balance to authenticated;
grant update (proof_url) on public.orders to authenticated;
