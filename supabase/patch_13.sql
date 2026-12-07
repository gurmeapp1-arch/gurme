-- =====================================================
-- YAMA 13: Rezervasyonu olan slotun saati ve kontenjanı korunur
--  * Üzerinde iptal edilmemiş rezervasyon varken slotun tarihi/saati değiştirilemez.
--  * Kontenjan, mevcut rezervasyonlardaki toplam kişinin altına düşürülemez (sunucuda kontrol).
--  * İndirim oranı ve kontenjanı artırma serbest kalır.
-- Supabase > SQL Editor > New query'ye (BOŞ sorgu) yapıştırıp RUN. Tekrar çalıştırılabilir.
-- =====================================================
create or replace function protect_booked_slot()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  booked int;
begin
  select coalesce(sum(party_size), 0) into booked
  from reservations where slot_id = old.id and status <> 'cancelled';

  if booked > 0 and (
       new.slot_date is distinct from old.slot_date
    or new.start_time is distinct from old.start_time
    or new.end_time is distinct from old.end_time
  ) then
    raise exception 'Rezervasyonu olan slotun tarihi ve saati değiştirilemez.';
  end if;

  if new.capacity < booked then
    raise exception 'Bu slotta zaten % kişilik rezervasyon var, kontenjan bunun altına düşürülemez.', booked;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_booked_slot on slots;
create trigger trg_protect_booked_slot
  before update on slots
  for each row execute function protect_booked_slot();
