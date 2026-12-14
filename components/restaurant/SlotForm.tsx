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
  const [mode, setMode] = useState<"indirim" | "paket">("indirim");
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
  const [bundleId, setBundleId] = useState("");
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

    const isBundle = mode === "paket";
    const discount = Number(form.discount_percent);
    const capacity = Number(form.capacity);
    if (form.end_time <= form.start_time)
      return setMsg({ ok: false, text: "Bitiş saati, başlangıç saatinden sonra olmalı." });
    if (!isBundle && !(discount >= 5 && discount <= 70))
      return setMsg({ ok: false, text: "İndirim oranı %5 ile %70 arasında olmalı." });
    if (isBundle && !bundleId) return setMsg({ ok: false, text: "Hangi paketi açacağını seç." });
    if (!(capacity >= 1)) return setMsg({ ok: false, text: "Kontenjan en az 1 kişi olmalı." });
    if (repeat && days.length === 0)
      return setMsg({ ok: false, text: "Tekrar için en az bir gün seç." });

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

    // Geçmiş olanları ve zaten var olanları ayıkla. Bir paket saati, aynı
    // restoranın aynı saatteki indirim slotuyla çakışabilir (iki ayrı satır
    // olduğu için dedupe anahtarına paket kimliğini de katıyoruz).
    const nowDate = new Date();
    const exists = new Set(
      existing.map((s) => `${s.slot_date}|${hm(s.start_time)}|${s.bundle_id ?? ""}`)
    );
    let past = 0;
    let dup = 0;
    const rows = [];
    for (const d of dates) {
      if (toDate(d, form.end_time) <= nowDate) {
        past++;
        continue;
      }
      const key = `${d}|${form.start_time}|${isBundle ? bundleId : ""}`;
      if (exists.has(key)) {
        dup++;
        continue;
      }
      if (isBundle) {
        rows.push({
          restaurant_id: restaurantId,
          slot_date: d,
          start_time: form.start_time,
          end_time: form.end_time,
          discount_percent: 0,
          capacity,
          bundle_id: bundleId,
        });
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
    }

    if (rows.length === 0)
      return setMsg({
        ok: false,
        text: dup > 0 ? "Bu saatte zaten bu türde bir slotun var." : "Geçmiş bir saat için slot açamazsın.",
      });
    if (rows.length > MAX_SLOTS)
      return setMsg({ ok: false, text: `Tek seferde en fazla ${MAX_SLOTS} slot açılabilir.` });

    setBusy(true);
    const { error } = await supabase.from("slots").insert(rows);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "Slot açılamadı: " + error.message });

    const notes = [dup ? `${dup} tanesi zaten vardı` : "", past ? `${past} tanesi geçmişte kaldı` : ""]
      .filter(Boolean)
      .join(", ");
    setMsg({
      ok: true,
      text: `${rows.length} ${isBundle ? "paket saati" : "slot"} açıldı${notes ? " (" + notes + ")" : ""}.`,
    });
    await onCreated();
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-gray-200">
      <div>
        <h2 className="text-lg font-bold text-gray-900">
          {mode === "paket" ? "Yeni paket saati aç" : "Yeni indirim aç"}
        </h2>
        <p className="text-sm text-gray-500">
          {mode === "paket"
            ? "Bir paketin rezervasyon alabileceği saati ve kontenjanı aç. Müşteriler hemen görür."
            : "Sakin saatini seç, indirim oranını yaz. Müşteriler hemen görür."}
        </p>
      </div>

      {bundles.length > 0 && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("indirim")}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-bold ring-1 ${
              mode === "indirim"
                ? "bg-[#0a4430] text-white ring-[#0a4430]"
                : "bg-white text-gray-700 ring-gray-300"
            }`}
          >
            İndirim
          </button>
          <button
            type="button"
            onClick={() => setMode("paket")}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-bold ring-1 ${
              mode === "paket"
                ? "bg-[#0a4430] text-white ring-[#0a4430]"
                : "bg-white text-gray-700 ring-gray-300"
            }`}
          >
            Paket
          </button>
        </div>
      )}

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

        {mode === "paket" ? (
          <div>
            <label className="label">Hangi paket?</label>
            <select className="input" value={bundleId} onChange={(e) => setBundleId(e.target.value)}>
              <option value="">Seç...</option>
              {bundles.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {b.price} ₺
                </option>
              ))}
            </select>
          </div>
        ) : (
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
        )}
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

      {mode === "indirim" && (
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
      )}

      {mode === "paket" && (
        <p className="rounded-xl bg-gray-50 p-4 text-xs text-gray-600">
          Bu, normal indirim slotlarından ayrı, kendi kontenjanı olan bir rezervasyon saatidir.
          Aynı saatte bir de indirim açmak istersen, modu &quot;İndirim&quot;e çevirip aynı tarih ve
          saatle tekrar aç — ikisi ayrı satırlar olduğu için çakışmaz, müşteri hangisini isterse onu
          seçer.
        </p>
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
              Seçtiğin tarihten itibaren, seçili günlerde aynı saat ve{" "}
              {mode === "paket" ? "paketle" : "indirimle"} slotlar açılır. Zaten olan ve geçmişte
              kalanlar atlanır.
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
        {busy ? "Açılıyor..." : mode === "paket" ? "Paketi yayınla" : "İndirimi yayınla"}
      </button>
    </form>
  );
}
