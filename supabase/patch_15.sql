-- =====================================================
-- YAMA 15: Bundle'lar (özel teklifler) için ayrı rezervasyon saatleri
--  * slots tablosuna bundle_id eklenir. Dolu olduğunda bu slot bir "indirim"
--    değil, belirli bir paketin rezervasyon saatidir (saati/kontenjanı var,
--    indirim yüzdesi yok).
--  * Bundle saatleri normal slotlarla birebir aynı rezervasyon/iptal/
--    Geldi-Gelmedi/engelleme kurallarına tabidir (aynı reservations tablosu,
--    aynı book_reservation/cancel_reservation/mark_attendance fonksiyonları).
--  * Bundle saati, aynı restoranın aynı saatteki indirim slotuyla çakışabilir
--    (iki ayrı satır olduğu için "zaten slotun var" engeli devreye girmez).
--  * Rezervasyon anındaki paket fiyatı donuyor (reservations.bundle_price),
--    restoran sonradan fiyatı değiştirirse eski rezervasyonlar etkilenmez.
-- Supabase > SQL Editor > New query'ye (BOŞ sorgu) yapıştırıp RUN. Tekrar çalıştırılabilir.
-- =====================================================

alter table public.slots
  add column if not exists bundle_id uuid references public.bundles(id) on delete cascade;

alter table public.slots drop constraint if exists slots_discount_percent_check;
alter table public.slots add constraint slots_discount_percent_check
  check (bundle_id is not null or (discount_percent >= 5 and discount_percent <= 70));

alter table public.reservations
  add column if not exists bundle_price integer;

-- Rezervasyon oluşurken: normal slotsa indirim oranını, bundle slotsa paketin
-- o anki fiyatını donar.
create or replace function lock_reservation_discount()
returns trigger
language plpgsql security definer
set search_path = public
as $function$
declare
  s slots;
  bprice int;
begin
  select * into s from slots where id = new.slot_id;
  if found then
    if s.bundle_id is not null then
      select price into bprice from bundles where id = s.bundle_id;
      new.bundle_price := bprice;
      new.discount_percent := 0;
    else
      new.discount_percent := slot_discount_at(
        s.slot_date, s.start_time, s.discount_percent, s.discount_far, s.discount_mid, now()
      );
    end if;
  end if;
  return new;
end;
$function$;

-- slots_public: mevcut sütunlar aynı sırada kalır (CREATE OR REPLACE VIEW kuralı
-- gereği), bundle bilgileri en sona eklenir.
create or replace view public.slots_public as
 SELECT s.id,
    s.restaurant_id,
    r.name AS restaurant_name,
    r.district,
    r.address,
    r.description,
    s.slot_date,
    s.start_time,
    s.end_time,
    slot_discount_at(s.slot_date, s.start_time, s.discount_percent, s.discount_far, s.discount_mid) AS discount_percent,
    s.capacity,
    (s.capacity - (COALESCE(( SELECT sum(rv.party_size) AS sum
           FROM reservations rv
          WHERE ((rv.slot_id = s.id) AND (rv.status <> 'cancelled'::reservation_status))), (0)::bigint))::integer) AS remaining,
    r.cover_url,
    r.logo_url,
    rt.avg_rating,
    COALESCE(rt.review_count, 0) AS review_count,
    r.category,
    r.hours,
    r.instagram,
    r.menu_url,
    slot_next_discount(s.slot_date, s.start_time, s.discount_percent, s.discount_far, s.discount_mid) AS next_discount,
    slot_next_change_at(s.slot_date, s.start_time, s.discount_far, s.discount_mid) AS next_change_at,
    s.bundle_id,
    b.name AS bundle_name,
    b.price AS bundle_price,
    b.description AS bundle_description,
    b.image_url AS bundle_image_url
   FROM ((slots s
     JOIN restaurants r ON ((r.id = s.restaurant_id)))
     LEFT JOIN restaurant_ratings rt ON ((rt.restaurant_id = r.id)))
     LEFT JOIN bundles b ON ((b.id = s.bundle_id))
  WHERE r.approved;
