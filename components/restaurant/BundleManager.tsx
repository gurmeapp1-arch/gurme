"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import ConfirmButton from "@/components/ConfirmButton";
import ImageUpload from "@/components/ImageUpload";
import { removeImageByUrl } from "@/lib/image";
import type { Bundle } from "@/lib/types";

export default function BundleManager({ restaurantId }: { restaurantId: string }) {
  const [list, setList] = useState<Bundle[] | null>(null);
  const [form, setForm] = useState({ name: "", description: "", price: "", valid_text: "" });
  const [image, setImage] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", description: "", price: "", valid_text: "" });
  const [editBusy, setEditBusy] = useState(false);
  const [editErr, setEditErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("bundles")
      .select("*")
      .eq("restaurant_id", restaurantId)
      .order("created_at");
    if (error) {
      setMsg({ ok: false, text: "Paketler yüklenemedi: " + error.message });
      setList([]);
      return;
    }
    setList((data ?? []) as Bundle[]);
  }, [restaurantId]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const price = Math.round(Number(form.price));
    if (!form.name.trim()) return setMsg({ ok: false, text: "Paketin adını yaz." });
    if (!(price >= 1 && price <= 99999))
      return setMsg({ ok: false, text: "Fiyatı TL olarak yaz (örnek: 180)." });
    setBusy(true);
    const { error } = await supabase.from("bundles").insert({
      restaurant_id: restaurantId,
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      valid_text: form.valid_text.trim() || null,
      ...(image ? { image_url: image } : {}),
    });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "Paket eklenemedi: " + error.message });
    setForm({ name: "", description: "", price: "", valid_text: "" });
    setImage(null);
    setMsg({ ok: true, text: "Paket eklendi, müşteriler hemen görür." });
    await load();
  }

  function startEdit(b: Bundle) {
    setEditErr("");
    setEditId(b.id);
    setDraft({
      name: b.name,
      description: b.description ?? "",
      price: String(b.price),
      valid_text: b.valid_text ?? "",
    });
  }

  async function saveEdit(b: Bundle) {
    setEditErr("");
    const price = Math.round(Number(draft.price));
    if (!draft.name.trim()) return setEditErr("Paketin adını yaz.");
    if (!(price >= 1 && price <= 99999)) return setEditErr("Fiyatı TL olarak yaz (örnek: 180).");
    setEditBusy(true);
    const { error } = await supabase
      .from("bundles")
      .update({
        name: draft.name.trim(),
        description: draft.description.trim() || null,
        price,
        valid_text: draft.valid_text.trim() || null,
      })
      .eq("id", b.id);
    setEditBusy(false);
    if (error) return setEditErr("Kaydedilemedi: " + error.message);
    setEditId(null);
    setMsg({ ok: true, text: "Teklif güncellendi, müşteriler yeni halini görür." });
    await load();
  }

  async function toggle(b: Bundle) {
    const { error } = await supabase.from("bundles").update({ active: !b.active }).eq("id", b.id);
    if (error) return setMsg({ ok: false, text: "Güncellenemedi: " + error.message });
    await load();
  }

  async function setBundleImage(b: Bundle, url: string) {
    const { error } = await supabase.from("bundles").update({ image_url: url }).eq("id", b.id);
    if (error) throw new Error("Kaydedilemedi: " + error.message);
    await removeImageByUrl(b.image_url);
    await load();
  }

  async function remove(b: Bundle) {
    const id = b.id;
    const { error } = await supabase.from("bundles").delete().eq("id", id);
    if (error) return setMsg({ ok: false, text: "Silinemedi: " + error.message });
    await removeImageByUrl(b.image_url);
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-gray-200">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Yeni özel teklif</h2>
          <p className="text-sm text-gray-500">
            Örnek: &quot;Sabah paketi: sandviç + kahve&quot;. Müşteriler restoran sayfanın en üstünde görür,
            kasada rezervasyon kodunu gösterip paketi söyler.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Paketin adı</label>
            <input
              className="input"
              maxLength={60}
              placeholder="Sabah paketi"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Fiyat (TL)</label>
            <input
              type="number"
              inputMode="numeric"
              className="input"
              min={1}
              placeholder="180"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">İçeriği (isteğe bağlı)</label>
            <input
              className="input"
              maxLength={160}
              placeholder="Sandviç + filtre kahve"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Ne zaman geçerli? (isteğe bağlı)</label>
            <input
              className="input"
              maxLength={60}
              placeholder="Her gün 09:00–12:00"
              value={form.valid_text}
              onChange={(e) => set("valid_text", e.target.value)}
            />
          </div>
        </div>
        <ImageUpload
          label="Fotoğraf (isteğe bağlı)"
          hint="Paketin fotoğrafı teklif kartında arka plan olur. Yemeğin yakın çekimi iyi görünür."
          kind="bundle"
          restaurantId={restaurantId}
          value={image}
          onSaved={async (url) => setImage(url)}
        />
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
          {busy ? "Ekleniyor..." : "Teklifi yayınla"}
        </button>
      </form>

      <section>
        <h2 className="mb-2 font-bold text-gray-900">Tekliflerim</h2>
        {list === null ? (
          <p className="text-gray-500">Yükleniyor...</p>
        ) : list.length === 0 ? (
          <p className="text-gray-600">Henüz teklif eklemedin.</p>
        ) : (
          <ul className="space-y-2">
            {list.map((b) => (
              <li key={b.id} className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
                {editId === b.id ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="label">Paketin adı</label>
                        <input
                          className="input"
                          maxLength={60}
                          value={draft.name}
                          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="label">Fiyat (TL)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          className="input"
                          min={1}
                          value={draft.price}
                          onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="label">İçeriği</label>
                        <input
                          className="input"
                          maxLength={160}
                          value={draft.description}
                          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="label">Ne zaman geçerli?</label>
                        <input
                          className="input"
                          maxLength={60}
                          value={draft.valid_text}
                          onChange={(e) => setDraft({ ...draft, valid_text: e.target.value })}
                        />
                      </div>
                    </div>
                    {editErr && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{editErr}</p>}
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => saveEdit(b)} className="btn btn-sm" disabled={editBusy}>
                        {editBusy ? "Kaydediliyor..." : "Kaydet"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditId(null)}
                        className="text-sm text-gray-600 underline"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : (
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-gray-900">
                      {b.name} · {b.price} ₺
                    </p>
                    {b.description && <p className="text-sm text-gray-600">{b.description}</p>}
                    {b.valid_text && <p className="text-xs text-gray-500">{b.valid_text}</p>}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      b.active ? "bg-green-50 text-green-800" : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {b.active ? "Yayında" : "Kapalı"}
                  </span>
                </div>
                )}
                <div className="mt-3">
                  <ImageUpload
                    label="Fotoğraf"
                    kind="bundle"
                    restaurantId={restaurantId}
                    value={b.image_url ?? null}
                    onSaved={(url) => setBundleImage(b, url)}
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  {editId !== b.id && (
                    <button
                      type="button"
                      onClick={() => startEdit(b)}
                      className="text-sm font-semibold text-[#14664a] underline"
                    >
                      Düzenle
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggle(b)}
                    className="text-sm font-semibold text-[#14664a] underline"
                  >
                    {b.active ? "Yayından kaldır" : "Tekrar yayınla"}
                  </button>
                  <ConfirmButton
                    label="Sil"
                    question="Paket silinsin mi?"
                    onConfirm={() => remove(b)}
                    className="text-sm text-red-700 underline"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
