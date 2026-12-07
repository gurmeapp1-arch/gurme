-- Canlı veritabanı doğrulaması (sadece okur, hiçbir şeyi değiştirmez).
-- Supabase > SQL Editor > New query > yapıştır > Run. Sonuç tek satır; hepsi true veya 1 olmalı.
select
  (select count(*) from pg_proc where proname = 'update_reservation_party')              as yama9,
  (select count(*) from pg_proc where proname = 'admin_set_booking_override')            as yama10_izin,
  (select prosrc like '%2 aktif%' from pg_proc where proname = 'book_reservation')       as yama10_sinir,
  (select prosrc like '%slot bittikten%' from pg_proc where proname = 'mark_attendance') as yama11,
  (select prosrc like '%no_show_block_until%' from pg_proc where proname = 'book_reservation') as yama12_hafta_blogu,
  (select count(*) from pg_trigger where tgname = 'trg_protect_booked_slot')             as yama13_tetikleyici,
  (select bool_and(relrowsecurity) from pg_class
     where relnamespace = 'public'::regnamespace
       and relname in ('profiles','restaurants','slots','reservations','reviews','favorites','restaurant_photos')) as rls_hepsi_acik;
