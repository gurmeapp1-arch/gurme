-- Canlı veritabanı doğrulaması (sadece okur, hiçbir şeyi değiştirmez).
-- Supabase > SQL Editor > New query > yapıştır > Run. Sonuç tek satır; hepsi true/1 olmalı.
select
  (select count(*) from pg_proc where proname = 'update_reservation_party')            as yama9_kisi_sayisi_degistirme,
  (select count(*) from pg_proc where proname = 'admin_set_booking_override')          as yama10_admin_izni,
  (select count(*) from information_schema.columns
     where table_name = 'profiles' and column_name = 'booking_override')               as yama10_sutun,
  (select prosrc like '%2 aktif%' from pg_proc where proname = 'book_reservation')     as yama10_rezervasyon_siniri,
  (select prosrc like '%slot bittikten%' from pg_proc where proname = 'mark_attendance') as yama11_gelmedi_kurali,
  (select bool_and(relrowsecurity) from pg_class
     where relnamespace = 'public'::regnamespace
       and relname in ('profiles','restaurants','slots','reservations','reviews','favorites','restaurant_photos')) as rls_hepsi_acik;
