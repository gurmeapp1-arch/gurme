"use client";

import { stepsText } from "@/lib/discount";
import ConfirmButton from "@/components/ConfirmButton";
import BillCalc from "@/components/restaurant/BillCalc";
import CapacityBar from "@/components/CapacityBar";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useNow } from "@/lib/useNow";
import { useAuth } from "@/components/AuthProvider";
import { PageSpinner } from "@/components/RoleGuard";
import { Stars } from "@/components/Stars";
import ProfileEditor from "@/components/restaurant/ProfileEditor";
import SlotForm from "@/components/restaurant/SlotForm";
import SlotCopy from "@/components/restaurant/SlotCopy";
import QrCard from "@/components/restaurant/QrCard";
import BundleManager from "@/components/restaurant/BundleManager";
import { fmtDate, fmtShort, hm, istDate, toDate } from "@/lib/time";
import { toWhatsAppNumber, whatsAppLink } from "@/lib/config";
import type { Bundle, Reservation, Restaurant, Review, Slot, Status } from "@/lib/types";

const STATUS_LABEL: Record<Status, string> = {
  confirmed: "Bekleniyor",
  cancelled: "İptal",
  attended: "Geldi",
  no_show: "Gelmedi",
};

// Yeni rezervasyon geldiğinde kısa bir bip sesi (tarayıcı izin vermezse sessiz kalır)
function beep() {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    /* sessiz geç */
  }
}

function announce(added: Reservation[]) {
  beep();
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    const r = added[0];
    new Notification("Yeni rezervasyon", {
      body: `${r.reservation_name} · ${r.party_size} kişi · ${r.code}${
        added.length > 1 ? ` (+${added.length - 1} rezervasyon daha)` : ""
      }`,
    });
  }
}

export default function RestoranPage() {
  const { user } = useAuth();
  const now = useNow();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [restLoaded, setRestLoaded] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState<{ avg: number; count: number } | null>(null);
  const [msg, setMsg] = useState("");
  const [fresh, setFresh] = useState<Reservation[]>([]);
  const [notifPerm, setNotifPerm] = useState("unsupported");
  const seen = useRef<Set<string> | null>(null);
  const [tab, setTab] = useState<"rez" | "slot" | "paket" | "profil" | "qr">("rez");

  const loadAll = useCallback(async () => {
    if (!user) return;
    const { data: r } = await supabase
      .from("restaurants")
      .select("id, name, district, approved, address, phone, description, cover_url, logo_url, category, hours, instagram, menu_url")
      .eq("owner_id", user.id)
      .maybeSingle();
    const rest = r as Restaurant | null;
    setRestaurant(rest);
    setRestLoaded(true);
    if (!rest || !rest.approved) return;

    const from = istDate(new Date(Date.now() - 45 * 86400000));
    const [{ data: s }, { data: bl }] = await Promise.all([
      supabase
        .from("slots")
        .select(
          "id, slot_date, start_time, end_time, discount_percent, discount_far, discount_mid, capacity, bundle_id, bundle:bundles(name, price)"
        )
        .eq("restaurant_id", rest.id)
        .gte("slot_date", from)
        .order("slot_date")
        .order("start_time"),
      supabase
        .from("bundles")
        .select("*")
        .eq("restaurant_id", rest.id)
        .eq("active", true)
        .order("created_at"),
    ]);
    const slotList = (s ?? []) as unknown as Slot[];
    setSlots(slotList);
    setBundles((bl ?? []) as Bundle[]);

    // Not: slot_id listesiyle .in(...) filtrelemek yerine restoranın slotlarına
    // join ile bağlanıyoruz. Uzun süre açık kalan restoranlarda (haftalık
    // tekrarla ile yüzlerce slot birikebiliyor) .in() filtresi URL'yi çok
    // uzatıp isteğin 400 ile reddedilmesine (ve rezervasyonların sessizce boş
    // görünmesine) yol açıyordu.
    const { data: rv, error: rvErr } = await supabase
      .from("reservations")
      .select(
        "id, code, slot_id, party_size, discount_percent, bundle_price, reservation_name, phone, status, slots!inner(restaurant_id)"
      )
      .eq("slots.restaurant_id", rest.id)
      .order("created_at");
    if (rvErr) setMsg(rvErr.message);
    const rvList = (rv ?? []) as unknown as Reservation[];
    setReservations(rvList);

    // Yeni rezervasyon geldi mi? (ilk yüklemede sadece mevcutları kaydet)
    if (seen.current === null) {
      seen.current = new Set(rvList.map((x) => x.id));
    } else {
      const known = seen.current;
      const added = rvList.filter((x) => !known.has(x.id));
      if (added.length > 0) {
        added.forEach((x) => known.add(x.id));
        setFresh((f) => [...added, ...f]);
        announce(added);
      }
    }

    const [{ data: rt }, { data: rvw }] = await Promise.all([
      supabase
        .from("restaurant_ratings")
        .select("avg_rating, review_count")
        .eq("restaurant_id", rest.id)
        .maybeSingle(),
      supabase
        .from("reviews_public")
        .select("id, rating, comment, created_at, reviewer_name")
        .eq("restaurant_id", rest.id)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);
    setRating(rt ? { avg: rt.avg_rating as number, count: rt.review_count as number } : null);
    setReviews((rvw ?? []) as Review[]);
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Her 30 saniyede bir ve sekmeye dönünce yenile: yeni rezervasyonlar kendiliğinden gelir
  useEffect(() => {
    const t = setInterval(loadAll, 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") loadAll();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadAll]);

  useEffect(() => {
    setNotifPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  }, []);

  // Yeni rezervasyon varken sekme başlığında sayı görünsün
  useEffect(() => {
    if (fresh.length === 0) return;
    const prev = document.title;
    document.title = `(${fresh.length}) Yeni rezervasyon · Gurme`;
    return () => {
      document.title = prev;
    };
  }, [fresh.length]);

  const [q, setQ] = useState("");
  const [capError, setCapError] = useState<{ id: string; text: string } | null>(null);
  const [capEdit, setCapEdit] = useState<{ id: string; value: string; booked: number } | null>(null);
  const [timeEdit, setTimeEdit] = useState<{
    id: string;
    slot_date: string;
    start_time: string;
    end_time: string;
  } | null>(null);
  const [timeError, setTimeError] = useState<{ id: string; text: string } | null>(null);
  const [timeBusy, setTimeBusy] = useState(false);

  async function saveTime() {
    if (!timeEdit) return;
    const { id, slot_date, start_time, end_time } = timeEdit;
    setTimeError(null);
    if (end_time <= start_time)
      return setTimeError({ id, text: "Bitiş saati, başlangıç saatinden sonra olmalı." });
    setTimeBusy(true);
    const { error } = await supabase
      .from("slots")
      .update({ slot_date, start_time, end_time })
      .eq("id", id);
    setTimeBusy(false);
    if (error) return setTimeError({ id, text: error.message });
    setTimeEdit(null);
    loadAll();
  }

  async function saveCapacity() {
    if (!capEdit) return;
    const id = capEdit.id;
    setCapError(null);
    const n = Number(capEdit.value);
    if (!Number.isInteger(n) || n < 1) return setCapError({ id, text: "Kontenjan en az 1 kişi olmalı." });
    if (n < capEdit.booked)
      return setCapError({
        id,
        text: `Bu slotta zaten ${capEdit.booked} kişilik rezervasyon var, kontenjan bunun altına düşürülemez.`,
      });
    const { error } = await supabase.from("slots").update({ capacity: n }).eq("id", id);
    if (error) return setCapError({ id, text: error.message });
    setCapEdit(null);
    loadAll();
  }

  async function deleteSlot(id: string) {
    setCapError(null);
    const { error } = await supabase.from("slots").delete().eq("id", id);
    if (error) setCapError({ id, text: "Rezervasyonu olan slot silinemez." });
    else loadAll();
  }

  async function mark(id: string, status: "attended" | "no_show") {
    setMsg("");
    const { error } = await supabase.rpc("mark_attendance", { p_id: id, p_status: status });
    if (error) setMsg(error.message);
    else loadAll();
  }

  if (!restaurant || !now) {
    if (restLoaded && !restaurant)
      return (
        <div className="card">
          <p className="font-semibold">Restoran kaydın bulunamadı.</p>
          <p className="mt-1 text-sm text-gray-600">
            Sayfayı yenile. Düzelmezse bize ulaş.
          </p>
        </div>
      );
    return <PageSpinner />;
  }

  if (!restaurant.approved)
    return (
      <div className="space-y-6">
        <div className="card">
          <h1 className="font-display text-3xl font-extrabold text-[#0a4430]">{restaurant.name}</h1>
          <p className="mt-3">
            Kaydın alındı ve yönetici onayı bekliyor. Onaylandığında bu sayfadan indirim slotu
            açabileceksin. Bu arada fotoğrafını ve tanıtım yazını hazırlayabilirsin.
          </p>
        </div>
        <ProfileEditor restaurant={restaurant} onSaved={loadAll} />
      </div>
    );

  const upcomingSlots = slots.filter((s) => toDate(s.slot_date, s.end_time) >= now);
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const startOf = (r: Reservation) => {
    const s = slotById.get(r.slot_id);
    return s ? toDate(s.slot_date, s.start_time).getTime() : 0;
  };
  const endOf = (r: Reservation) => {
    const s = slotById.get(r.slot_id);
    return s ? toDate(s.slot_date, s.end_time) : new Date(0);
  };
  const upcomingRes = reservations
    .filter((r) => r.status !== "cancelled" && endOf(r) >= now)
    .sort((a, b) => startOf(a) - startOf(b));
  const pastRes = reservations
    .filter((r) => endOf(r) < now && r.status !== "cancelled")
    .sort((a, b) => startOf(b) - startOf(a));
  // Slotu bitmiş ama Geldi/Gelmedi işaretlenmemiş rezervasyonlar
  const unmarked = pastRes.filter((r) => r.status === "confirmed");
  // Bu ay (Türkiye saatiyle) gelen müşteriler
  const monthStart = istDate(now).slice(0, 8) + "01";
  const monthRes = reservations.filter((r) => {
    const sl = slotById.get(r.slot_id);
    return sl && sl.slot_date >= monthStart && r.status !== "cancelled";
  });
  const monthAttended = monthRes
    .filter((r) => r.status === "attended")
    .reduce((n, r) => n + r.party_size, 0);
  const today = istDate(now);
  const todayRes = upcomingRes.filter((r) => slotById.get(r.slot_id)?.slot_date === today);
  const todayPeople = todayRes.reduce((n, r) => n + r.party_size, 0);

  const renderRes = (r: Reservation, withDate = false) => {
    const s = slotById.get(r.slot_id);
    if (!s) return null;
    const isBundle = !!s.bundle_id;
    const bundleLabel = `${s.bundle?.name ?? "Paket"} · ${r.bundle_price ?? s.bundle?.price ?? "?"} ₺`;
    const wa = toWhatsAppNumber(r.phone);
    const started = toDate(s.slot_date, s.start_time) <= now;
    // "Gelmedi" yalnızca slot bittikten sonra işaretlenebilir (müşteri slot içinde geç gelebilir)
    const ended = toDate(s.slot_date, s.end_time) <= now;
    const cancelled = r.status === "cancelled";
    return (
      <li
        key={r.id}
        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
          cancelled ? "opacity-50" : ""
        }`}
      >
        <div className="min-w-0">
          <p className="font-semibold text-gray-900">
            {r.reservation_name} <span className="font-normal text-gray-500">· {r.party_size} kişi</span>
          </p>
          {withDate && (
            <p className="text-sm text-gray-500">
              {fmtDate(s.slot_date)} · {hm(s.start_time)}–{hm(s.end_time)} ·{" "}
              {isBundle ? bundleLabel : `%${r.discount_percent ?? s.discount_percent}`}
            </p>
          )}
          <p className="mt-0.5 text-sm">
            <a href={`tel:${r.phone}`} className="text-gray-700 underline">
              {r.phone}
            </a>
            {wa && (
              <>
                {" · "}
                <a
                  href={whatsAppLink(
                    wa,
                    `Merhaba ${r.reservation_name}, Gurme üzerinden ${r.code} kodlu rezervasyonunuz için yazıyoruz.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-700 underline"
                >
                  WhatsApp
                </a>
                {" · "}
                <a
                  href={whatsAppLink(
                    wa,
                    `Merhaba ${r.reservation_name}, ${fmtDate(s.slot_date)} ${hm(s.start_time)}-${hm(s.end_time)} arasında ${restaurant.name} için ${r.party_size} kişilik rezervasyonunuz var (kod: ${r.code}). Sizi bekliyoruz!`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#14664a] underline"
                >
                  Hatırlat
                </a>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-sm font-bold tracking-wide">
            {r.code}
          </span>
          <span className="rounded-full bg-[#dff3e6] px-2.5 py-1 text-xs font-bold text-[#0a4430]">
            {isBundle ? bundleLabel : `%${r.discount_percent ?? s.discount_percent}`}
          </span>
          {cancelled || r.status === "attended" || r.status === "no_show" ? (
            <span className="text-sm font-semibold text-gray-600">{STATUS_LABEL[r.status]}</span>
          ) : null}
          {started && !cancelled && (
            <>
              <button
                onClick={() => mark(r.id, "attended")}
                className="btn btn-sm"
                style={{ opacity: r.status === "no_show" ? 0.5 : 1 }}
              >
                Geldi
              </button>
              {ended ? (
                <button
                  onClick={() => mark(r.id, "no_show")}
                  className="btn btn-sm"
                  style={{ background: "#9b2c2c", opacity: r.status === "attended" ? 0.5 : 1 }}
                >
                  Gelmedi
                </button>
              ) : (
                <span className="text-xs text-gray-500">Gelmedi: slot bitince</span>
              )}
            </>
          )}
        </div>
        {!isBundle && !cancelled && r.status !== "no_show" && (
          <div className="w-full">
            <BillCalc percent={r.discount_percent ?? s.discount_percent} />
          </div>
        )}
      </li>
    );
  };

  // Yaklaşan rezervasyonları gün ve saat dilimine göre grupla (MHRS gibi)
  const renderGrouped = (list: Reservation[]) => {
    const dates = [...new Set(list.map((r) => slotById.get(r.slot_id)!.slot_date))];
    return (
      <div className="space-y-6">
        {dates.map((d) => {
          const dayRes = list.filter((r) => slotById.get(r.slot_id)!.slot_date === d);
          const slotIds = [...new Set(dayRes.map((r) => r.slot_id))];
          return (
            <div key={d}>
              <h3 className="mb-2 text-lg font-extrabold text-gray-900">
                {d === today ? `Bugün · ${fmtDate(d)}` : fmtDate(d)}
              </h3>
              <div className="space-y-3">
                {slotIds.map((sid) => {
                  const sl = slotById.get(sid)!;
                  const rs = dayRes.filter((r) => r.slot_id === sid);
                  const people = rs.reduce((n, r) => n + r.party_size, 0);
                  return (
                    <div key={sid} className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 px-4 py-2 text-sm">
                        <span className="font-bold text-gray-900">
                          {hm(sl.start_time)}–{hm(sl.end_time)}
                        </span>
                        <span className="text-gray-500">
                          {sl.bundle_id ? `${sl.bundle?.name ?? "Paket"}` : `${stepsText(sl)} indirim`} ·{" "}
                          {people}/{sl.capacity} kişi
                        </span>
                        <div className="w-full">
                          <CapacityBar booked={people} capacity={sl.capacity} />
                        </div>
                      </div>
                      <ul className="divide-y divide-gray-100">{rs.map((r) => renderRes(r))}</ul>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const tabs: { id: "rez" | "slot" | "paket" | "profil" | "qr"; label: string; badge?: number }[] = [
    { id: "rez", label: "Rezervasyonlar", badge: upcomingRes.length },
    { id: "slot", label: "İndirimlerim" },
    { id: "paket", label: "Özel teklifler" },
    { id: "qr", label: "Tanıtım kartı" },
    { id: "profil", label: "Profil" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {restaurant.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={restaurant.logo_url} alt="" className="h-14 w-14 rounded-full object-cover" />
        )}
        <div>
          <h1 className="text-2xl font-extrabold leading-tight text-gray-900 sm:text-3xl">
            {restaurant.name}
          </h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
            {restaurant.district}
            {rating && (
              <span className="inline-flex items-center gap-1">
                <Stars value={rating.avg} /> {rating.avg.toFixed(1)} ({rating.count})
              </span>
            )}
          </p>
        </div>
      </div>

      <p className="-mt-3 text-sm">
        <Link href="/restoran-rehberi" className="font-semibold text-[#14664a] underline">
          Nasıl kullanılır? (kısa rehber)
        </Link>
      </p>

      <div className="-mx-4 flex gap-1 overflow-x-auto border-b border-gray-200 px-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold sm:px-4 sm:text-base ${
              tab === t.id
                ? "border-[#0a4430] text-[#0a4430]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            {t.label}
            {t.badge ? (
              <span className="ml-1.5 rounded-full bg-[#0a4430] px-2 py-0.5 text-xs text-white">
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {msg && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{msg}</p>}

      {tab === "rez" && (
        <div className="space-y-5">
          {fresh.length > 0 && (
            <div className="rounded-xl border border-[#ebb035] bg-[#fff8e6] p-4" role="status">
              <p className="font-bold text-[#0a4430]">
                {fresh.length === 1
                  ? "Yeni rezervasyon geldi"
                  : `${fresh.length} yeni rezervasyon geldi`}
              </p>
              <ul className="mt-1 text-sm text-gray-700">
                {fresh.slice(0, 5).map((r) => (
                  <li key={r.id}>
                    {r.code} · {r.reservation_name} · {r.party_size} kişi
                  </li>
                ))}
              </ul>
              <button onClick={() => setFresh([])} className="btn btn-sm mt-3">
                Tamam
              </button>
            </div>
          )}

          {notifPerm === "default" && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 text-sm ring-1 ring-gray-200">
              <p>Yeni rezervasyon gelince bildirim al (sayfa açıkken çalışır).</p>
              <button
                className="btn btn-sm"
                onClick={() => Notification.requestPermission().then(setNotifPerm)}
              >
                Bildirimleri aç
              </button>
            </div>
          )}

          {unmarked.length > 0 && (
            <div className="rounded-xl border border-[#ebb035] bg-[#fff8e6] p-4">
              <p className="font-bold text-[#0a4430]">
                {unmarked.length} rezervasyonu henüz işaretlemedin
              </p>
              <p className="mt-1 text-sm text-gray-700">
                Müşteri geldi mi, gelmedi mi? Lütfen işaretle, rakamlarımız buna bağlı.
              </p>
              <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
                {unmarked.slice(0, 10).map((r) => renderRes(r, true))}
              </ul>
              {unmarked.length > 10 && (
                <p className="mt-2 text-xs text-gray-600">
                  İlk 10 tanesi gösteriliyor, işaretledikçe diğerleri gelir.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-x-8 gap-y-2 rounded-xl bg-white px-5 py-4 ring-1 ring-gray-200">
            <p className="text-gray-600">
              <span className="text-2xl font-extrabold text-[#0a4430]">{todayPeople}</span> kişi bugün
              bekleniyor
            </p>
            <p className="text-gray-600">
              <span className="text-2xl font-extrabold text-[#0a4430]">{monthAttended}</span> kişi bu ay
              geldi
            </p>
          </div>

          <div>
            <input
              className="input"
              placeholder="Kodla ara (örn. GRM-4821), ya da isim, telefon"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoCapitalize="characters"
            />
            {q.trim().length >= 2 &&
              (() => {
                const raw = q.trim().toLowerCase();
                const code = raw.replace(/[^a-z0-9]/g, "");
                const digits = raw.replace(/\D/g, "");
                const hits = reservations.filter(
                  (r) =>
                    (code.length >= 3 && r.code.toLowerCase().replace(/[^a-z0-9]/g, "").includes(code)) ||
                    r.reservation_name.toLowerCase().includes(raw) ||
                    (digits.length >= 3 && r.phone.replace(/\D/g, "").includes(digits))
                );
                return hits.length === 0 ? (
                  <p className="mt-2 rounded-lg bg-white p-3 text-sm text-gray-600 ring-1 ring-gray-200">
                    Bu aramayla rezervasyon bulunamadı.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
                    {hits.slice(0, 10).map((r) => renderRes(r, true))}
                  </ul>
                );
              })()}
          </div>

          <section>
            {upcomingRes.length === 0 ? (
              <div className="rounded-xl bg-white p-6 text-center ring-1 ring-gray-200">
                <p className="text-gray-700">Aktif rezervasyon yok.</p>
                <button onClick={() => setTab("slot")} className="btn btn-sm mt-3">
                  İndirim aç
                </button>
              </div>
            ) : (
              renderGrouped(upcomingRes)
            )}
            <p className="mt-3 text-xs text-gray-500">
              Müşteri kodunu masada gösterir, indirimi kasada sen uygularsın. &quot;Hatırlat&quot;a
              basınca WhatsApp hazır mesajla açılır.
            </p>
          </section>

          {pastRes.length > 0 && (
            <details className="rounded-xl bg-white ring-1 ring-gray-200">
              <summary className="cursor-pointer px-4 py-3 font-semibold text-gray-700">
                Geçmiş rezervasyonlar ({pastRes.length})
              </summary>
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {pastRes.map((r) => renderRes(r, true))}
              </ul>
            </details>
          )}
        </div>
      )}

      {tab === "slot" && (
        <div className="space-y-5">
          <SlotCopy restaurantId={restaurant.id} slots={slots} onCreated={loadAll} />
          <SlotForm
            restaurantId={restaurant.id}
            existing={slots}
            bundles={bundles}
            onCreated={loadAll}
          />

          <section>
            <h2 className="mb-2 font-bold text-gray-900">Açık indirimler</h2>
            {upcomingSlots.length === 0 ? (
              <p className="text-gray-600">Henüz açık indirimin yok.</p>
            ) : (
              <div className="space-y-4">
                {[...new Set(upcomingSlots.map((s) => s.slot_date))].map((d) => (
                  <div key={d}>
                    <p className="mb-1.5 text-sm font-semibold text-gray-700">{fmtDate(d)}</p>
                    <ul className="divide-y divide-gray-100 rounded-xl bg-white ring-1 ring-gray-200">
                      {upcomingSlots
                        .filter((s) => s.slot_date === d)
                        .map((s) => {
                          const booked = reservations
                            .filter((r) => r.slot_id === s.id && r.status !== "cancelled")
                            .reduce((n, r) => n + r.party_size, 0);
                          return (
                            <li
                              key={s.id}
                              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                            >
                              <div className="min-w-[140px]">
                                {timeEdit?.id === s.id ? (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <input
                                      type="date"
                                      className="input"
                                      style={{ width: "9.5rem" }}
                                      min={now ? istDate(now) : undefined}
                                      value={timeEdit.slot_date}
                                      onChange={(e) => setTimeEdit({ ...timeEdit, slot_date: e.target.value })}
                                      aria-label="Yeni tarih"
                                    />
                                    <input
                                      type="time"
                                      className="input"
                                      style={{ width: "6.5rem" }}
                                      value={timeEdit.start_time}
                                      onChange={(e) => setTimeEdit({ ...timeEdit, start_time: e.target.value })}
                                      aria-label="Yeni başlangıç saati"
                                    />
                                    <span className="text-gray-500">–</span>
                                    <input
                                      type="time"
                                      className="input"
                                      style={{ width: "6.5rem" }}
                                      value={timeEdit.end_time}
                                      onChange={(e) => setTimeEdit({ ...timeEdit, end_time: e.target.value })}
                                      aria-label="Yeni bitiş saati"
                                    />
                                    <button onClick={saveTime} className="btn btn-sm" disabled={timeBusy}>
                                      {timeBusy ? "Kaydediliyor..." : "Kaydet"}
                                    </button>
                                    <button
                                      onClick={() => {
                                        setTimeEdit(null);
                                        setTimeError(null);
                                      }}
                                      className="text-sm text-gray-600 underline"
                                    >
                                      Vazgeç
                                    </button>
                                    {timeError?.id === s.id && (
                                      <p className="w-full rounded-lg bg-red-50 p-2 text-sm text-red-700">
                                        {timeError.text}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <>
                                    <p className="text-lg font-bold">
                                      {hm(s.start_time)}–{hm(s.end_time)}
                                    </p>
                                    <p className="text-sm text-gray-500">
                                      {s.bundle_id
                                        ? `Paket: ${s.bundle?.name ?? "?"} · ${s.bundle?.price ?? "?"} ₺`
                                        : `${stepsText(s)} indirim`}
                                    </p>
                                    {toDate(s.slot_date, s.start_time) > now ? (
                                      <button
                                        onClick={() =>
                                          setTimeEdit({
                                            id: s.id,
                                            slot_date: s.slot_date,
                                            start_time: hm(s.start_time),
                                            end_time: hm(s.end_time),
                                          })
                                        }
                                        className="mt-0.5 text-sm text-[#14664a] underline"
                                      >
                                        Saati düzenle
                                      </button>
                                    ) : (
                                      <p className="mt-0.5 text-xs text-gray-400">
                                        Başladı, saati değiştirilemez
                                      </p>
                                    )}
                                  </>
                                )}
                              </div>
                              <div className="flex-1 min-w-[120px]">
                                <CapacityBar booked={booked} capacity={s.capacity} />
                                <p className="mt-1 text-xs text-gray-500">
                                  {booked}/{s.capacity} kişi
                                  {booked >= s.capacity ? " · dolu" : ""}
                                </p>
                              </div>
                              <div className="w-full">
                              {capEdit?.id === s.id ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="number"
                                    min={Math.max(1, booked)}
                                    className="input"
                                    style={{ width: "5rem" }}
                                    value={capEdit.value}
                                    onChange={(e) => setCapEdit({ ...capEdit, value: e.target.value })}
                                    aria-label="Yeni kontenjan"
                                  />
                                  <button onClick={saveCapacity} className="btn btn-sm">
                                    Kaydet
                                  </button>
                                  <button onClick={() => setCapEdit(null)} className="text-sm text-gray-600 underline">
                                    Vazgeç
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-4">
                                  <button
                                    onClick={() => setCapEdit({ id: s.id, value: String(s.capacity), booked })}
                                    className="text-sm text-[#14664a] underline"
                                  >
                                    Kontenjanı düzenle
                                  </button>
                                  <ConfirmButton
                                    label="Sil"
                                    question="Slot silinsin mi?"
                                    onConfirm={() => deleteSlot(s.id)}
                                    className="text-sm text-red-700 underline"
                                  />
                                </div>
                              )}
                              {capError?.id === s.id && (
                                <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{capError.text}</p>
                              )}
                              </div>
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "paket" && <BundleManager restaurantId={restaurant.id} />}

      {tab === "qr" && <QrCard restaurantName={restaurant.name} />}

      {tab === "profil" && (
        <div className="space-y-8">
          <ProfileEditor restaurant={restaurant} onSaved={loadAll} />

          <section>
            <h2 className="mb-2 font-bold text-gray-900">Müşteri yorumları</h2>
            {reviews.length === 0 ? (
              <p className="text-gray-600">
                Henüz yorum yok. Müşteri geldikten sonra &quot;Geldi&quot; işaretlersen yorum yazabilir.
              </p>
            ) : (
              <ul className="divide-y divide-gray-100 rounded-xl bg-white ring-1 ring-gray-200">
                {reviews.map((r) => (
                  <li key={r.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{r.reviewer_name}</span>
                      <span className="text-xs text-gray-500">{fmtShort(r.created_at)}</span>
                    </div>
                    <Stars value={r.rating} />
                    {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
