"use client";

import { useState } from "react";

// Kasadaki çalışan için sade hesap makinesi: hesap tutarını yazar, indirimi ve ödenecek tutarı görür.
// Hiçbir yere kaydedilmez.

function parseTl(input: string): number | null {
  let s = input.replace(/\s|₺|TL/gi, "");
  if (!s) return null;
  if (s.includes(".") && s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // 1.250 -> 1250
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const fmt = (kurus: number) =>
  (kurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";

export default function BillCalc({ percent }: { percent: number }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  const total = parseTl(text);
  const totalK = total === null ? null : Math.round(total * 100);
  const discK = totalK === null ? null : Math.round((totalK * percent) / 100);
  const payK = totalK === null || discK === null ? null : totalK - discK;

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="py-2 text-sm font-semibold text-[#14664a] underline">
        İndirim hesapla
      </button>
    );

  return (
    <div className="w-full rounded-xl bg-[#f7f3e8] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm font-semibold text-gray-700" htmlFor="bill">
          Hesap tutarı
        </label>
        <input
          id="bill"
          inputMode="decimal"
          autoFocus
          placeholder="örn. 847"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="input w-32 min-w-[7rem] flex-1"
        />
        <span className="text-sm text-gray-600">₺</span>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setText("");
          }}
          className="ml-auto text-sm text-gray-500 underline"
        >
          Kapat
        </button>
      </div>
      {payK !== null && discK !== null ? (
        <div className="mt-3 space-y-1">
          <p className="text-sm text-gray-700">
            İndirim (%{percent}): <b>{fmt(discK)}</b>
          </p>
          <p className="text-2xl font-extrabold text-[#0a4430]">Ödenecek: {fmt(payK)}</p>
        </div>
      ) : (
        text.trim() !== "" && <p className="mt-2 text-sm text-red-700">Tutarı rakamla yaz.</p>
      )}
    </div>
  );
}
