-- =====================================================
-- YAMA 14: Başlamış bir slotun saati/tarihi artık değiştirilemez
--  * Yama 13, sadece rezervasyonu olan slotun saatini koruyordu.
--  * Bu yama, rezervasyonu olsun olmasın, slotun BAŞLANGIÇ saati geçtiyse
--    tarih/saat değişikliğini engeller. Başlamadan önce serbest kalır.
--  * Kontenjan ve indirim oranı kuralları aynı kalır.
-- Supabase > SQL Editor > New query'ye (BOŞ sorgu) yapıştırıp RUN. Tekrar çalıştırılabilir.
-- =====================================================
create or replace function protect_booked_slot()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  booked int;
  started boolean;
begin
  select coalesce(sum(party_size), 0) into booked
  from reservations where slot_id = old.id and status <> 'cancelled';

  started := (old.slot_date + old.start_time) at time zone 'Europe/Istanbul' <= now();

  if (
       new.slot_date is distinct from old.slot_date
    or new.start_time is distinct from old.start_time
    or new.end_time is distinct from old.end_time
  ) then
    if booked > 0 then
      raise exception 'Rezervasyonu olan slotun tarihi ve saati değiştirilemez.';
    end if;
    if started then
      raise exception 'Slot başladıktan sonra tarihi ve saati değiştirilemez.';
    end if;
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
