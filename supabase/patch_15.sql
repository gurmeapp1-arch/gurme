-- =====================================================
-- YAMA 15: Özel tekliflere fotoğraf
-- Supabase > SQL Editor > New query'ye (BOŞ sorgu) yapıştırıp RUN. Tekrar çalıştırılabilir.
-- =====================================================
alter table public.bundles
  add column if not exists image_url text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bundles_image_url_len') then
    alter table public.bundles
      add constraint bundles_image_url_len check (image_url is null or char_length(image_url) <= 500);
  end if;
end $$;
