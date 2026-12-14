"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useNow } from "@/lib/useNow";
import { addDays, hm, istDate, toDate, weekdayOf, WEEKDAYS } from "@/lib/time";
import { autoSteps } from "@/lib/discount";
import type { Bundle, Slot } from "@/lib/types";

const MAX_SLOTS = 400;

export default function SlotForm({
  restaurantId,
  existing,
  bundles,
  onCreated,
}: {
  restaurantId: string;
  existing: Slot[];
  bundles: Bundle[];
  onCreated: () => Promise<void>;
}) {
  const now = useNow();
  const [form, setForm] = useState({
    slot_date: "",
    start_time: "14:00",
    end_time: "17:30",
    discount_percent: "40",
    capacity: "20",
  });
  const [steps, setSteps] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [days, setDays] = useState<number[]>([]);
  const [weeks, setWeeks] = useState("4");
  const [openBundle, setOpenBundle] = useState(false);
  const [bundleId, setBundleId] = useState("");
  const [bundleCapacity, setBundleCapacity] = useState("10");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Tarih alanına varsayılan olarak bugünü yaz (sayfa tarayıcıda açılınca)
  useEffect(() => {
    setForm((f) => (f.slot_date ? f : { ...f, slot_date: istDate(new Date()) }));
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function toggleRepeat(on: boolean) {
    setRepeat(on);
    // Tekrar açılınca seçili tarihin haftanın günü otomatik işaretlensin
    if (on && days.length === 0 && form.slot_date) setDays([weekdayOf(form.slot_date)]);
  }

  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const discount = Number(form.discount_percent);
    const capacity = Number(form.capacity);
    if (form.end_time <= form.start_time)
      return setMsg({ ok: false, text: "Bitiş saati, başlangıç saatinden sonra olmalı." });
    if (!(discount >= 5 && discount <= 70))
      return setMsg({ ok: false, text: "İndirim oranı %5 ile %70 arasında olmalı." });
    if (!(capacity >= 1)) return setMsg({ ok: false, text: "Kontenjan en az 1 kişi olmalı." });
    if (repeat && days.length === 0)
      return setMsg({ ok: false, text: "Tekrar için en az bir gün seç." });

    let bundleCap = 0;
    if (openBundle) {
      if (!bundleId) return setMsg({ ok: false, text: "Hangi paketi açacağını seç." });
      bundleCap = Number(bundleCapacity);
      if (!(bundleCap >= 1)) return setMsg({ ok: false, text: "Paket için kontenjan en az 1 kişi olmalı." });
    }

    // Hangi tarihlerde slot açılacak?
    let dates: string[] = [form.slot_date];
    if (repeat) {
      const total = Number(weeks) * 7;
      dates = [];
      for (let i = 0; i < total; i++) {
        const d = addDays(form.slot_date, i);
        if (days.includes(weekdayOf(d))) dates.push(d);
      }
    }

    // Geçmiş olanları ve zaten var olanları ayıkla. Bundle saati, aynı saatteki
    // indirim slotuyla çakışabilir: dedupe anahtarına paket kimliğini de katıyoruz.
    const nowDate = new Date();
    const exists = new Set(
      existing.map((s) => `${s.slot_date}|${hm(s.start_time)}|${s.bundle_id ?? ""}`)
    );
    let past = 0;
    let dup = 0;
    let bundlePast = 0;
    let bundleDup = 0;
    const rows = [];
    const bundleRows = [];
    for (const d of dates) {
      if (toDate(d, form.end_time) <= nowDate) {
        past++;
        if (openBundle) bundlePast++;
        continue;
      }
      if (exists.has(`${d}|${form.start_time}|`)) {
        dup++;
      } else {
        const hoursAway = (toDate(d, form.start_time).getTime() - nowDate.getTime()) / 3600000;
        const st = steps
          ? autoSteps(discount, hoursAway)
          : { far: null, mid: null, base: discount };
        rows.push({
          restaurant_id: restaurantId,
          slot_date: d,
          start_time: form.start_time,
          end_time: form.end_time,
          discount_percent: st.base,
          discount_far: st.far,
          discount_mid: st.mid,
          capacity,
        });
      }
      if (openBundle) {
        if (exists.has(`${d}|${form.start_time}|${bundleId}`)) {
          bundleDup++;
        } else {
          bundleRows.push({
            restaurant_id: restaurantId,
            slot_date: d,
            start_time: form.start_time,
            end_time: form.end_time,
            discount_percent: 0,
            capacity: bundleCap,
            bundle_id: bundleId,
          });
        }
      }
    }

    if (rows.length === 0 && bundleRows.length === 0)
      return setMsg({
        ok: false,
        text: dup > 0 || bundleDup > 0 ? "Bu saatlerde zaten slotun var." : "Geçmiş bir saat için slot açamazsın.",
      });
    if (rows.length + bundleRows.length > MAX_SLOTS)
      return setMsg({ ok: false, text: `Tek seferde en fazla ${MAX_SLOTS} slot açılabilir.` });

    setBusy(true);
    const { error } = await supabase.from("slots").insert([...rows, ...bundleRows]);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "Slot açılamadı: " + error.message });

    const notes = [
      dup ? `${dup} indirim zaten vardı` : "",
      past ? `${past} tanesi geçmişte kaldı` : "",
      bundleRows.length ? `${bundleRows.length} paket saati açıldı` : "",
      bundleDup ? `${bundleDup} paket saati zaten vardı` : "",
      bundlePast && !past ? `${bundlePast} paket saati geçmişte kaldı` : "",
    ]
      .filter(Boolean)
      .join(", ");
    setMsg({
      ok: true,
      text: `${rows.length} slot açıldı${notes ? " (" + notes + ")" : ""}.`,
    });
    await onCreated();
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-gray-200">
      <div>
        <h2 className="text-lg font-bold text-gray-900">Yeni indirim aç</h2>
        <p className="text-sm text-gray-500">Sakin saatini seç, indirim oranını yaz. Müşteriler hemen görür.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">{repeat ? "Başlangıç tarihi" : "Tarih"}</label>
          <input
            type="date"
            className="input"
            required
            min={now ? istDate(now) : undefined}
            value={form.slot_date}
            onChange={(e) => set("slot_date", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Başlangıç</label>
            <input
              type="time"
              className="input"
              required
              value={form.start_time}
              onChange={(e) => set("start_time", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Bitiş</label>
            <input
              type="time"
              className="input"
              required
              value={form.end_time}
              onChange={(e) => set("end_time", e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label">{steps ? "Başlangıç indirimi (%)" : "İndirim oranı (%)"}</label>
          <input
            type="number"
            className="input"
            required
            min={5}
            max={70}
            value={form.discount_percent}
            onChange={(e) => set("discount_percent", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Kaç kişilik yer?</label>
          <input
            type="number"
            className="input"
            required
            min={1}
            value={form.capacity}
            onChange={(e) => set("capacity", e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-xl bg-gray-50 p-4">
        <label className="flex cursor-pointer items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={steps}
            onChange={(e) => setSteps(e.target.checked)}
          />
          İndirim zamanla azalsın
        </label>
        {steps && (
          <p className="mt-2 text-xs text-gray-600">
            Sadece başlangıç indirimini yaz, sistem slota yaklaştıkça iki kez düşürür.
            {Number(form.discount_percent) >= 5 &&
              (() => {
                const t = autoSteps(Number(form.discount_percent), 72);
                return ` Örnek: %${t.far} → %${t.mid} → %${t.base}.`;
              })()}{" "}
            Müşteri, rezervasyon yaptığı andaki oranı alır.
          </p>
        )}
      </div>

      {bundles.length > 0 && (
        <div className="rounded-xl bg-gray-50 p-4">
          <label className="flex cursor-pointer items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={openBundle}
              onChange={(e) => setOpenBundle(e.target.checked)}
            />
            Bu saatte bir paket de aç
          </label>
          {openBundle && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Hangi paket?</label>
                <select
                  className="input"
                  value={bundleId}
                  onChange={(e) => setBundleId(e.target.value)}
                >
                  <option value="">Seç...</option>
                  {bundles.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} · {b.price} ₺
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Paket için kaç kişilik yer?</label>
                <input
                  type="number"
                  className="input"
                  min={1}
                  value={bundleCapacity}
                  onChange={(e) => setBundleCapacity(e.target.value)}
                />
              </div>
              <p className="text-xs text-gray-600 sm:col-span-2">
                Paket, yukarıdaki tarih ve saatte, yukarıdaki indirimle aynı anda ayrı bir
                rezervasyon olarak açılır. Müşteri ikisinden birini seçip rezervasyon yapar.
              </p>
            </div>
          )}
        </div>
      )}

      <details className="rounded-xl bg-gray-50 p-4">
        <summary className="cursor-pointer font-semibold text-gray-700">
          Gelişmiş: her hafta tekrarla{repeat ? " (açık)" : ""}
        </summary>
        <label className="mt-3 flex cursor-pointer items-center gap-2 font-semibold">
          <input type="checkbox" checked={repeat} onChange={(e) => toggleRepeat(e.target.checked)} />
          Her hafta tekrarla
        </label>
        {repeat && (
          <div className="mt-3 space-y-3">
            <div>
              <p className="label">Hangi günler?</p>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((w) => (
                  <button
                    key={w.d}
                    type="button"
                    onClick={() => toggleDay(w.d)}
                    aria-pressed={days.includes(w.d)}
                    className="rounded-full px-4 py-1.5 text-sm font-bold"
                    style={{
                      background: days.includes(w.d) ? "#0a4430" : "#fff",
                      color: days.includes(w.d) ? "#fff" : "#0a4430",
                      boxShadow: "inset 0 0 0 1.5px #0a4430",
                    }}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Kaç hafta boyunca?</label>
              <select
                className="input"
                style={{ width: "auto" }}
                value={weeks}
                onChange={(e) => setWeeks(e.target.value)}
              >
                {[1, 2, 4, 8, 12, 26, 52].map((n) => (
                  <option key={n} value={n}>
                    {n} hafta
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-gray-600">
              Seçtiğin tarihten itibaren, seçili günlerde aynı saat ve indirimle slotlar açılır. Zaten
              olan ve geçmişte kalanlar atlanır.
            </p>
          </div>
        )}
      </details>

      {msg && (
        <p
          className={`rounded-lg p-3 text-sm ${
            msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      <button className="btn btn-gold" disabled={busy}>
        {busy ? "Açılıyor..." : "İndirimi yayınla"}
      </button>
    </form>
  );
}
