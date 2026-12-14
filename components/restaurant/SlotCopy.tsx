"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useNow } from "@/lib/useNow";
import { addDays, hm, istDate, toDate } from "@/lib/time";
import { autoSteps } from "@/lib/discount";
import type { Slot } from "@/lib/types";

// Tek tıkla slot kopyalama: dünün slotlarını bugüne ya da önümüzdeki 7 günü gelecek haftaya.
export default function SlotCopy({
  restaurantId,
  slots,
  onCreated,
}: {
  restaurantId: string;
  slots: Slot[];
  onCreated: () => Promise<void>;
}) {
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!now) return null;

  const today = istDate(now);
  const yesterday = addDays(today, -1);
  const weekEnd = addDays(today, 6);

  const dayAgo = slots.filter((s) => s.slot_date === yesterday);
  const thisWeek = slots.filter((s) => s.slot_date >= today && s.slot_date <= weekEnd);

  async function copy(source: Slot[], shift: number) {
    setMsg(null);
    const nowDate = new Date();
    const exists = new Set(
      slots.map((s) => `${s.slot_date}|${hm(s.start_time)}|${s.bundle_id ?? ""}`)
    );
    const rows = [];
    let dup = 0;
    let past = 0;
    for (const s of source) {
      const d = addDays(s.slot_date, shift);
      if (toDate(d, s.end_time) <= nowDate) {
        past++;
        continue;
      }
      if (exists.has(`${d}|${hm(s.start_time)}|${s.bundle_id ?? ""}`)) {
        dup++;
        continue;
      }
      // Kademeli indirimi olan slotlarda başlangıç oranından yeniden hesapla
      const stepped = s.discount_far != null || s.discount_mid != null;
      let base = s.discount_percent;
      let far: number | null = null;
      let mid: number | null = null;
      if (stepped) {
        const hoursAway = (toDate(d, s.start_time).getTime() - nowDate.getTime()) / 3600000;
        const st = autoSteps((s.discount_far ?? s.discount_mid) as number, hoursAway);
        base = st.base;
        far = st.far;
        mid = st.mid;
      }
      rows.push({
        restaurant_id: restaurantId,
        slot_date: d,
        start_time: s.start_time,
        end_time: s.end_time,
        discount_percent: base,
        discount_far: s.bundle_id ? null : far,
        discount_mid: s.bundle_id ? null : mid,
        capacity: s.capacity,
        ...(s.bundle_id ? { bundle_id: s.bundle_id } : {}),
      });
    }
    if (rows.length === 0)
      return setMsg({
        ok: false,
        text: dup > 0 ? "Bu saatlerde zaten slotun var." : "Kopyalanacak uygun slot yok.",
      });

    setBusy(true);
    const { error } = await supabase.from("slots").insert(rows);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "Kopyalanamadı: " + error.message });
    const notes = [dup ? `${dup} tanesi zaten vardı` : "", past ? `${past} tanesi geçmişte kaldı` : ""]
      .filter(Boolean)
      .join(", ");
    setMsg({ ok: true, text: `${rows.length} slot açıldı${notes ? " (" + notes + ")" : ""}.` });
    await onCreated();
  }

  return (
    <div className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-gray-200">
      <div>
        <h2 className="text-lg font-bold text-gray-900">Hızlı kopyala</h2>
        <p className="text-sm text-gray-500">
          Aynı indirimleri yeniden yazmadan tek tıkla aç. Örnek: bu Cumartesi 14:00 açıksa, gelecek
          Cumartesi 14:00 da açılır.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-sm w-full sm:w-auto"
          disabled={busy || dayAgo.length === 0}
          onClick={() => copy(dayAgo, 1)}
        >
          Dünkü indirimlerimi bugün de aç ({dayAgo.length})
        </button>
        <button
          type="button"
          className="btn btn-sm w-full sm:w-auto"
          disabled={busy || thisWeek.length === 0}
          onClick={() => copy(thisWeek, 7)}
        >
          Bu haftaki indirimlerimi gelecek hafta da aç ({thisWeek.length})
        </button>
      </div>
      {msg && (
        <p
          className={`rounded-lg p-3 text-sm ${
            msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}
