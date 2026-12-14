/* eslint-disable @next/next/no-img-element */
"use client";

import BackButton from "@/components/BackButton";
import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useNow } from "@/lib/useNow";
import { hm, istDate, lastVisibleDate, toDate } from "@/lib/time";
import { RatingBadge, Stars } from "@/components/Stars";
import { PageSpinner } from "@/components/RoleGuard";
import { dayLabel } from "@/components/RestaurantCard";
import type { PublicSlot } from "@/components/SlotCard";
import type { Bundle } from "@/lib/types";
import CapacityBar from "@/components/CapacityBar";
import { nextChangeText } from "@/lib/discount";
import { mapsLink } from "@/lib/maps";
import HeartButton from "@/components/HeartButton";
import { useFavorites } from "@/lib/useFavorites";

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer_name: string;
};

function RestoranSayfasi() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const now = useNow();
  const [slots, setSlots] = useState<PublicSlot[] | null>(null);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [day, setDay] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [bIdx, setBIdx] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const bundleScroller = useRef<HTMLDivElement>(null);
  const fav = useFavorites();

  useEffect(() => {
    // Listede bir gün filtresi seçiliyse o günle aç (?gun=2026-11-20)
    const g = new URLSearchParams(window.location.search).get("gun");
    if (g && /^\d{4}-\d{2}-\d{2}$/.test(g)) setDay(g);
    const from = istDate(new Date(Date.now() - 86400000));
    supabase
      .from("slots_public")
      .select("*")
      .eq("restaurant_id", restaurantId)
      .gte("slot_date", from)
      .then(({ data, error }) => {
        setLoadError(!!error);
        setSlots((data ?? []) as PublicSlot[]);
      });
    supabase
      .from("bundles")
      .select("*")
      .eq("restaurant_id", restaurantId)
      .eq("active", true)
      .order("created_at")
      .then(({ data, error }) => {
        if (!error) setBundles((data ?? []) as Bundle[]);
      });
    supabase
      .from("restaurant_photos")
      .select("url")
      .eq("restaurant_id", restaurantId)
      .order("created_at")
      .then(({ data, error }) => {
        if (!error) setPhotos((data ?? []).map((p: { url: string }) => p.url));
      });
    supabase
      .from("reviews_public")
      .select("id, rating, comment, created_at, reviewer_name")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setReviews((data ?? []) as ReviewRow[]));
  }, [restaurantId]);

  if (!now || slots === null) return <PageSpinner />;

  const upcoming = slots
    .filter((s) => toDate(s.slot_date, s.end_time) >= now && s.slot_date <= lastVisibleDate(now))
    .sort(
      (a, b) =>
        toDate(a.slot_date, a.start_time).getTime() - toDate(b.slot_date, b.start_time).getTime()
    );

  if (slots.length === 0)
    return (
      <div className="card text-center">
        <p className="font-semibold">
          {loadError
            ? "Bir şeyler ters gitti, sayfayı yenile."
            : "Bu restoran bulunamadı ya da şu an indirimi yok."}
        </p>
        <Link href="/" className="btn btn-sm mt-3 inline-block">
          Tüm restoranlar
        </Link>
      </div>
    );

  const info = slots[0];
  const days = [...new Set(upcoming.map((s) => s.slot_date))];
  const selected = day && days.includes(day) ? day : days[0];
  const daySlots = upcoming.filter((s) => s.slot_date === selected);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackButton fallback="/" />

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200">
        {info.cover_url && (
          <img src={info.cover_url} alt={info.restaurant_name} className="h-48 w-full object-cover" />
        )}
        <div className="p-5">
          <div className="flex items-center gap-3">
            {info.logo_url && (
              <img src={info.logo_url} alt="" className="h-12 w-12 rounded-full object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-extrabold leading-tight">{info.restaurant_name}</h1>
              <p className="text-sm text-gray-500">
                {info.district}
                {info.address ? ` · ${info.address}` : ""}
              </p>
            </div>
            {fav.enabled && (
              <HeartButton
                active={fav.ids.has(info.restaurant_id)}
                onToggle={() => fav.toggle(info.restaurant_id)}
                className="shrink-0 ring-1 ring-gray-200"
              />
            )}
          </div>
          <div className="mt-2">
            <RatingBadge avg={info.avg_rating} count={info.review_count} />
          </div>
          {info.description && <p className="mt-3 text-gray-700">{info.description}</p>}

          <a
            href={mapsLink(info.restaurant_name, info.district, info.address)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-[#0a4430] ring-1 ring-gray-300 hover:bg-gray-50"
          >
            📍 Haritada göster · yol tarifi
          </a>

          {(info.hours || info.instagram || info.menu_url) && (
            <dl className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
              {info.hours && (
                <div className="flex gap-3">
                  <dt className="w-24 shrink-0 font-semibold text-gray-500">Çalışma saatleri</dt>
                  <dd className="whitespace-pre-line text-gray-800">{info.hours}</dd>
                </div>
              )}
              {info.instagram && (
                <div className="flex gap-3">
                  <dt className="w-24 shrink-0 font-semibold text-gray-500">Instagram</dt>
                  <dd>
                    <a
                      href={`https://instagram.com/${info.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#14664a] underline"
                    >
                      @{info.instagram}
                    </a>
                  </dd>
                </div>
              )}
              {info.menu_url && /^https?:\/\//.test(info.menu_url) && (
                <div className="flex gap-3">
                  <dt className="w-24 shrink-0 font-semibold text-gray-500">Menü</dt>
                  <dd>
                    <a
                      href={info.menu_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#14664a] underline"
                    >
                      Menüyü gör
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>

      {bundles.length > 0 && (
        <section>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-gray-900">
            <span aria-hidden>✨</span> Özel teklifler
          </h2>
          <div
            ref={bundleScroller}
            onScroll={(e) => {
              const el = e.currentTarget;
              setBIdx(Math.round(el.scrollLeft / (el.clientWidth + 12)));
            }}
            className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {bundles.map((b) => (
              <div
                key={b.id}
                className="relative w-full shrink-0 snap-center overflow-hidden rounded-2xl p-5 text-white shadow-md"
                style={{
                  background: "linear-gradient(135deg,#0a4430 0%,#14664a 100%)",
                  minHeight: b.image_url ? 176 : undefined,
                }}
              >
                {b.image_url ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.image_url}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div
                      aria-hidden
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to top, rgba(10,68,48,.95) 0%, rgba(10,68,48,.55) 55%, rgba(10,68,48,.15) 100%)",
                      }}
                    />
                  </>
                ) : (
                  <div
                    aria-hidden
                    className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-25"
                    style={{ background: "#ebb035" }}
                  />
                )}
                <div
                  className={`relative flex items-end justify-between gap-3 ${
                    b.image_url ? "h-full min-h-[136px]" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className="text-xs font-extrabold uppercase tracking-[0.18em]"
                      style={{ color: "#ebb035", textShadow: "0 1px 6px rgba(0,0,0,.5)" }}
                    >
                      {b.name}
                    </p>
                    {b.description && (
                      <p
                        className="mt-1.5 text-xl font-bold italic leading-snug text-white"
                        style={{
                          fontFamily: "var(--font-display), Georgia, serif",
                          textShadow: "0 2px 10px rgba(0,0,0,.55)",
                        }}
                      >
                        {b.description}
                      </p>
                    )}
                    {b.valid_text && (
                      <span className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                        {b.valid_text}
                      </span>
                    )}
                  </div>
                  <p className="shrink-0 text-3xl font-extrabold" style={{ color: "#ebb035" }}>
                    {b.price} ₺
                  </p>
                </div>
              </div>
            ))}
          </div>
          {bundles.length > 1 && (
            <div className="mt-2 flex items-center justify-center gap-2" aria-label="Teklif seçici">
              {bundles.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`${i + 1}. teklif`}
                  onClick={() => {
                    const el = bundleScroller.current;
                    if (el) el.scrollTo({ left: i * (el.clientWidth + 12), behavior: "smooth" });
                  }}
                  className="h-2.5 rounded-full transition-all"
                  style={{
                    width: bIdx === i ? 22 : 10,
                    background: bIdx === i ? "#0a4430" : "#cfd8d3",
                  }}
                />
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-gray-500">
            Paketler isteğe bağlıdır: rezervasyonunla birlikte kullanabilirsin. Kullanmasan da rezervasyon indirimin geçerli olur. Her ikisi için de kasada kodunu göstermen yeterli.
          </p>
        </section>
      )}

      {photos.length > 0 && (
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {photos.map((u) => (
            <img
              key={u}
              src={u}
              alt=""
              loading="lazy"
              className="h-44 w-64 shrink-0 snap-start rounded-xl object-cover"
            />
          ))}
        </div>
      )}

      <section>
        <h2 className="text-xl font-extrabold text-gray-900">Gün ve saat seç</h2>
        {days.length === 0 ? (
          <p className="mt-2 text-gray-600">Şu an açık saat yok.</p>
        ) : (
          <>
            <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1">
              {days.map((d) => (
                <button
                  key={d}
                  onClick={() => setDay(d)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold ring-1 ${
                    d === selected
                      ? "bg-[#0a4430] text-white ring-[#0a4430]"
                      : "bg-white text-gray-800 ring-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {dayLabel(d, now)}
                </button>
              ))}
            </div>

            <ul className="mt-4 divide-y divide-gray-100 rounded-xl bg-white ring-1 ring-gray-200">
              {daySlots.map((s) => {
                const full = s.remaining <= 0;
                const started = toDate(s.slot_date, s.start_time) <= now;
                const isBundle = !!s.bundle_id;
                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-lg font-bold">
                        {hm(s.start_time)}–{hm(s.end_time)}
                      </p>
                      {isBundle && (
                        <>
                          <p className="text-sm font-semibold text-[#0a4430]">{s.bundle_name}</p>
                          {s.bundle_description && (
                            <p className="mt-0.5 max-w-[220px] text-sm text-gray-600">
                              {s.bundle_description}
                            </p>
                          )}
                        </>
                      )}
                      <div className="mt-1.5 w-36">
                        <CapacityBar booked={s.capacity - s.remaining} capacity={s.capacity} />
                        <p
                          className={`mt-1 text-xs ${
                            full
                              ? "text-gray-500"
                              : s.remaining / s.capacity <= 0.2
                                ? "font-bold text-red-600"
                                : "text-gray-500"
                          }`}
                        >
                          {full
                            ? "Dolu"
                            : s.remaining / s.capacity <= 0.2
                              ? `Son ${s.remaining} yer!`
                              : `${s.remaining} kişilik yer`}
                          {!full && started ? " · şu an açık" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="rounded-full bg-[#dff3e6] px-3 py-1 text-sm font-bold text-[#0a4430]">
                          {isBundle ? `${s.bundle_price} ₺` : `%${s.discount_percent}`}
                        </span>
                        {!isBundle && nextChangeText(s.next_discount, s.next_change_at) && (
                          <p className="mt-1 text-xs text-amber-700">
                            {nextChangeText(s.next_discount, s.next_change_at)}
                          </p>
                        )}
                      </div>
                      {full ? (
                        <span className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-400">
                          Dolu
                        </span>
                      ) : (
                        <Link href={`/rezervasyon/${s.id}`} className="btn btn-sm">
                          Seç
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {reviews.length > 0 && (
        <section>
          <h2 className="text-xl font-extrabold text-gray-900">Yorumlar</h2>
          <ul className="mt-3 divide-y divide-gray-100 rounded-xl bg-white ring-1 ring-gray-200">
            {reviews.map((r) => (
              <li key={r.id} className="px-4 py-3">
                <p className="font-semibold">{r.reviewer_name}</p>
                <Stars value={r.rating} />
                {r.comment && <p className="mt-1 text-sm text-gray-700">{r.comment}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RestoranSayfasi />
    </Suspense>
  );
}
