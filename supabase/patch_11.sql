-- patch_11: "Gelmedi" yalnızca slot bittikten sonra işaretlenebilsin.
-- Supabase > SQL Editor'a yapıştırıp Run'a bas. Güvenle tekrar çalıştırılabilir.
CREATE OR REPLACE FUNCTION public.mark_attendance(p_id uuid, p_status reservation_status)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  rv reservations;
  st timestamptz;
  en timestamptz;
begin
  if p_status not in ('attended', 'no_show') then
    raise exception 'Geçersiz durum.';
  end if;

  select * into rv from reservations where id = p_id for update;
  if not found then
    raise exception 'Rezervasyon bulunamadı.';
  end if;
  if rv.status = 'cancelled' then
    raise exception 'İptal edilmiş rezervasyon işaretlenemez.';
  end if;

  select (s.slot_date + s.start_time) at time zone 'Europe/Istanbul',
         (s.slot_date + s.end_time) at time zone 'Europe/Istanbul'
    into st, en
  from slots s join restaurants r on r.id = s.restaurant_id
  where s.id = rv.slot_id and (r.owner_id = auth.uid() or is_admin());

  if st is null then
    raise exception 'Bu işlem için yetkin yok.';
  end if;
  if now() < st then
    raise exception 'Slot başlamadan işaretleme yapılamaz.';
  end if;
  if p_status = 'no_show' and now() < en then
    raise exception 'Gelmedi, slot bittikten sonra işaretlenebilir.';
  end if;

  update reservations set status = p_status where id = p_id;
end;
$function$;
