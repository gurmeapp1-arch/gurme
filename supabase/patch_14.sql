-- =====================================================
-- YAMA 14: Özel teklifler (paketler) - 1. aşama: sadece vitrin
--  * Restoran kendi paketlerini ekler (ad, içerik, fiyat, geçerlilik notu).
--  * Müşteriler onaylı restoranın AÇIK paketlerini görür. Rezervasyon sistemine dokunmaz.
--  * Restoran başına en fazla 6 paket.
-- Supabase > SQL Editor > New query'ye (BOŞ sorgu) yapıştırıp RUN. Tekrar çalıştırılabilir.
-- =====================================================
create table if not exists public.bundles (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  description text check (description is null or char_length(description) <= 160),
  price integer not null check (price between 1 and 99999),
  valid_text text check (valid_text is null or char_length(valid_text) <= 60),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists bundles_restaurant_idx on public.bundles(restaurant_id);

alter table public.bundles enable row level security;

drop policy if exists bundles_select on public.bundles;
create policy bundles_select on public.bundles for select to public using (
  is_admin()
  or exists (select 1 from restaurants r where r.id = bundles.restaurant_id and r.owner_id = auth.uid())
  or (active and exists (select 1 from restaurants r where r.id = bundles.restaurant_id and r.approved))
);

drop policy if exists bundles_insert on public.bundles;
create policy bundles_insert on public.bundles for insert to authenticated with check (
  exists (select 1 from restaurants r where r.id = bundles.restaurant_id and r.owner_id = auth.uid() and r.approved)
);

drop policy if exists bundles_update on public.bundles;
create policy bundles_update on public.bundles for update to authenticated
  using (exists (select 1 from restaurants r where r.id = bundles.restaurant_id and r.owner_id = auth.uid()))
  with check (exists (select 1 from restaurants r where r.id = bundles.restaurant_id and r.owner_id = auth.uid()));

drop policy if exists bundles_delete on public.bundles;
create policy bundles_delete on public.bundles for delete to authenticated using (
  exists (select 1 from restaurants r where r.id = bundles.restaurant_id and r.owner_id = auth.uid())
);

revoke all on public.bundles from anon, authenticated;
grant select on public.bundles to anon, authenticated;
grant insert, update, delete on public.bundles to authenticated;

create or replace function limit_bundles()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if (select count(*) from bundles where restaurant_id = new.restaurant_id) >= 6 then
    raise exception 'En fazla 6 paket ekleyebilirsin.';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_limit_bundles on public.bundles;
create trigger trg_limit_bundles before insert on public.bundles
  for each row execute function limit_bundles();
