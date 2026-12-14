"use client";

import { nextChangeText } from "@/lib/discount";
import BackButton from "@/components/BackButton";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useNow } from "@/lib/useNow";
import { isValidPhone } from "@/lib/roles";
import { SUPPORT_WHATSAPP, whatsAppLink } from "@/lib/config";
import { RatingBadge, Stars } from "@/components/Stars";

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer_name: string;
};

type PublicSlot = {
  id: string;
  restaurant_id: string;
  description: string | null;
  cover_url: string | null;
  logo_url: string | null;
  avg_rating: number | null;
  review_count: number | null;
  restaurant_name: string;
  district: string;
  address: string | null;
  slot_date: string;
  start_time: string;
  end_time: string;
  discount_percent: number;
  next_discount?: number | null;
  next_change_at?: string | null;
  remaining: number;
  bundle_id?: string | null;
  bundle_name?: string | null;
  bundle_price?: number | null;
  bundle_description?: string | null;
};

const hm = (t: string) => t.slice(0, 5);
const toDate = (d: string, t: string) => new Date(`${d}T${hm(t)}:00+03:00`);

function RezervasyonForm() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const now = useNow();

  const [slot, setSlot] = useState<PublicSlot | null | undefined>(undefined);
  const [slotLoadError, setSlotLoadError] = useState(false);
  const [party, setParty] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("slots_public")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        setSlotLoadError(!!error);
        setSlot((data as PublicSlot) ?? null);
      });
  }, [id]);

  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const restaurantId = slot?.restaurant_id;
  useEffect(() => {
    if (!restaurantId) return;
    supabase
      .from("reviews_public")
      .select("id, rating, comment, created_at, reviewer_name")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setReviews((data ?? []) as ReviewRow[]));
  }, [restaurantId]);

  useEffect(() => {
    if (profile) {
      setName((n) => n || profile.full_name);
      setPhone((p) => p || profile.phone || "");
    }
  }, [profile]);

  if (slot === undefined || loading || !now) return <p>Yükleniyor...</p>;
  if (slot === null)
    return <p>{slotLoadError ? "Bir şeyler ters gitti, sayfayı yenile." : "Bu slot bulunamadı."}</p>;

  if (!user)
    return (
      <div className="card">
        <p>
          Rezervasyon yapmak için{" "}
          <Link href="/giris" className="font-semibold underline">giriş yap</Link> veya{" "}
          <Link href="/kayit" className="font-semibold underline">kayıt ol</Link>.
        </p>
      </div>
    );

  if (profile && profile.role !== "diner")
    return <p>Rezervasyon sadece müşteri hesaplarıyla yapılabilir.</p>;

  const ended = toDate(slot.slot_date, slot.end_time) < now;
  const maxParty = Math.max(1, Math.min(10, slot.remaining));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setError("");
    if (!name.trim()) return setError("Rezervasyon adını yazmalısın.");
    if (!isValidPhone(phone))
      return setError("Geçerli bir telefon numarası yaz (örn. 0532 123 45 67).");
    setBusy(true);
    const { data: created, error: err } = await supabase.rpc("book_reservation", {
      p_slot_id: slot.id,
      p_party_size: party,
      p_name: name.trim(),
      p_phone: phone.trim(),
    });
    setBusy(false);
    if (err) return setError(err.message);
    // Restorana e-posta bildirimi; başarısız olsa bile rezervasyon geçerli kalır.
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      const rid = (created as { id?: string } | null)?.id;
      if (token && rid)
        void fetch("/api/bildirim", {
          method: "POST",
          keepalive: true,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ reservationId: rid }),
        }).catch(() => {});
    } catch {}
    router.push("/rezervasyonlarim");
    router.refresh();
  }

  const dateText = new Date(`${slot.slot_date}T12:00:00`).toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="mx-auto max-w-md space-y-4">
      <BackButton fallback={`/rezervasyon/restoran/${slot.restaurant_id}`} />
      <div className="card overflow-hidden" style={{ padding: 0 }}>
        {slot.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={slot.cover_url} alt={slot.restaurant_name} className="h-44 w-full object-cover" />
        )}
        <div className="p-5">
        <div className="flex items-center gap-3">
          {slot.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={slot.logo_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
          )}
          <h1 className="font-display text-3xl font-extrabold leading-tight text-[#0a4430]">
            {slot.restaurant_name}
          </h1>
        </div>
        <div className="mt-1">
          <RatingBadge avg={slot.avg_rating} count={slot.review_count} />
        </div>
        <p className="mt-1 text-sm text-gray-600">
          {slot.district}
          {slot.address ? ` · ${slot.address}` : ""}
        </p>
        {slot.description && <p className="mt-2 text-sm">{slot.description}</p>}
        <p className="mt-3 font-semibold">
          {dateText} · {hm(slot.start_time)}–{hm(slot.end_time)}
        </p>
        {slot.bundle_id ? (
          <>
            <p className="mt-1">
              <span className="rounded-full bg-[#ebb035] px-3 py-1 font-bold text-[#0a4430]">
                {slot.bundle_name} · {slot.bundle_price} ₺
              </span>
            </p>
            {slot.bundle_description && (
              <p className="mt-2 text-sm text-gray-700">{slot.bundle_description}</p>
            )}
          </>
        ) : (
          <>
            <p className="mt-1">
              <span className="rounded-full bg-[#ebb035] px-3 py-1 font-bold text-[#0a4430]">
                %{slot.discount_percent} indirim
              </span>
            </p>
            {nextChangeText(slot.next_discount, slot.next_change_at) && (
              <p className="mt-2 text-sm text-amber-700">
                {nextChangeText(slot.next_discount, slot.next_change_at)}. Şimdi ayırırsan bu indirim sana kilitlenir.
              </p>
            )}
          </>
        )}
        <p className="mt-3 text-sm text-gray-600">
          {slot.bundle_id
            ? "Bu saatler içinde istediğin zaman gelebilirsin. Paket fiyatını kasada kodunla ödersin."
            : "Bu saatler içinde istediğin zaman gelebilirsin. İndirim, ödeme sırasında restoranda kodunla uygulanır."}
        </p>
        </div>
      </div>

      {ended || slot.remaining <= 0 ? (
        <p className="card">
          {ended ? "Bu slot sona erdi." : "Bu slotta yer kalmadı."}
        </p>
      ) : (
        <form onSubmit={submit} className="card space-y-4">
          <div>
            <label className="label">Kişi sayısı (en fazla {maxParty})</label>
            <select className="input" value={party}
              onChange={(e) => setParty(Number(e.target.value))}>
              {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n} kişi</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Rezervasyon adı</label>
            <input className="input" required value={name}
              onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Telefon</label>
            <input className="input" type="tel" required value={phone}
              onChange={(e) => setPhone(e.target.value)} />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
              {error.includes("gelmediğin için") && (
                <>
                  {" "}
                  Bir yanlışlık olduğunu düşünüyorsan{" "}
                  {SUPPORT_WHATSAPP ? (
                    <a
                      href={whatsAppLink(
                        SUPPORT_WHATSAPP,
                        "Merhaba, rezervasyona gelmedi olarak işaretlendiğimi ve bunun yanlış olduğunu düşünüyorum."
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold underline"
                    >
                      WhatsApp&apos;tan bize bildir
                    </a>
                  ) : (
                    "bize WhatsApp’tan bildir"
                  )}
                  .
                </>
              )}
            </p>
          )}

          <button className="btn btn-gold w-full" disabled={busy}>
            {busy ? "Rezervasyon yapılıyor..." : "Rezervasyonu onayla"}
          </button>
          <p className="text-xs text-gray-600">
            Rezervasyona 2 saat kalana kadar ücretsiz iptal edebilirsin. Gelemeyeceksen lütfen iptal et: 2 kez gelmezsen 1 hafta rezervasyon yapamazsın.
          </p>
        </form>
      )}

      {reviews.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold text-[#0a4430]">Müşteri yorumları</h2>
          {reviews.map((r) => (
            <div key={r.id} className="card">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{r.reviewer_name}</span>
                <Stars value={r.rating} />
              </div>
              {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
export default function RezervasyonPage() {
  return (
    <Suspense fallback={<p>Yükleniyor...</p>}>
      <RezervasyonForm />
    </Suspense>
  );
}