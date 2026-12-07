-- =====================================================
-- YAMA 12: "Gelmedi" kısıtlaması 1 hafta sürsün
--  * 2 veya daha fazla "Gelmedi" kaydı olan müşteri, SON gelmediği slotun bitişinden
--    itibaren 7 gün yeni rezervasyon yapamaz. Süre dolunca otomatik açılır.
--  * Yönetici izni (booking_override) yine her şeyin üstündedir.
--  * Yönetici kullanıcı listesine "blocked_until" eklenir.
-- Supabase > SQL Editor > New query'ye (BOŞ sorgu) yapıştırıp RUN. Tekrar çalıştırılabilir.
-- =====================================================

create or replace function no_show_block_until(p_user uuid)
returns timestamptz
language sql stable security definer
set search_path = public
as $$
  select case when count(*) >= 2
              then max((s.slot_date + s.end_time) at time zone 'Europe/Istanbul') + interval '7 days'
         end
  from reservations rv join slots s on s.id = rv.slot_id
  where rv.user_id = p_user and rv.status = 'no_show';
$$;
revoke execute on function no_show_block_until(uuid) from public, anon, authenticated;

drop function if exists admin_list_users();
create function admin_list_users()
returns table(
  id uuid, email text, full_name text, phone text, role text,
  created_at timestamptz, restaurant_name text,
  no_show_count int, booking_override boolean, blocked_until timestamptz
)
language plpgsql security definer
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yetkin yok.';
  end if;
  return query
    select u.id, u.email::text, p.full_name, p.phone, p.role::text, u.created_at,
           (select r.name from restaurants r where r.owner_id = u.id limit 1),
           (select count(*)::int from reservations rv
              where rv.user_id = u.id and rv.status = 'no_show'),
           coalesce(p.booking_override, false),
           no_show_block_until(u.id)
    from auth.users u
    left join profiles p on p.id = u.id
    order by u.created_at desc;
end;
$$;

create or replace function book_reservation(
  p_slot_id uuid, p_party_size integer, p_name text, p_phone text
)
returns reservations
language plpgsql security definer
set search_path = public
as $$
declare
  s slots;
  booked int;
  new_code text;
  res reservations;
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  allowed boolean;
  blocked timestamptz;
  active int;
begin
  if auth.uid() is null then
    raise exception 'Giriş yapmalısın.';
  end if;

  select coalesce(booking_override, false) into allowed from profiles where id = auth.uid();
  if not coalesce(allowed, false) then
    blocked := no_show_block_until(auth.uid());
    if blocked is not null and blocked > now() then
      raise exception 'Rezervasyonlarına 2 kez gelmediğin için % tarihine kadar yeni rezervasyon yapamıyorsun.',
        to_char(blocked at time zone 'Europe/Istanbul', 'DD.MM.YYYY HH24:MI');
    end if;

    select count(*) into active
    from reservations rv join slots sl on sl.id = rv.slot_id
    where rv.user_id = auth.uid() and rv.status = 'confirmed'
      and ((sl.slot_date + sl.end_time) at time zone 'Europe/Istanbul') > now();
    if active >= 2 then
      raise exception 'Aynı anda en fazla 2 aktif rezervasyonun olabilir. Birini iptal edebilir ya da bitmesini bekleyebilirsin.';
    end if;
  end if;

  select * into s from slots where id = p_slot_id for update;
  if not found then
    raise exception 'Slot bulunamadı.';
  end if;

  if not exists (select 1 from restaurants where id = s.restaurant_id and approved) then
    raise exception 'Bu restoran aktif değil.';
  end if;

  if ((s.slot_date + s.end_time) at time zone 'Europe/Istanbul') <= now() then
    raise exception 'Bu slot sona erdi.';
  end if;

  if exists (
    select 1 from reservations
    where slot_id = p_slot_id and user_id = auth.uid() and status <> 'cancelled'
  ) then
    raise exception 'Bu slot için zaten rezervasyonun var.';
  end if;

  select coalesce(sum(party_size), 0) into booked
  from reservations where slot_id = p_slot_id and status <> 'cancelled';

  if booked + p_party_size > s.capacity then
    raise exception 'Bu slotta yeterli kontenjan kalmadı.';
  end if;

  loop
    new_code := 'GRM-' || (
      select string_agg(substr(chars, 1 + floor(random() * length(chars))::int, 1), '')
      from generate_series(1, 4)
    );
    exit when not exists (select 1 from reservations where code = new_code);
  end loop;

  insert into reservations (code, slot_id, user_id, party_size, reservation_name, phone)
  values (new_code, p_slot_id, auth.uid(), p_party_size, p_name, p_phone)
  returning * into res;

  return res;
end;
$$;
