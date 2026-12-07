import BackButton from "@/components/BackButton";
import { SUPPORT_WHATSAPP, whatsAppLink } from "@/lib/config";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Restoran rehberi | Gurme",
};

function Step({ n, title, text, children }: { n: number; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0a4430] text-lg font-extrabold text-white">
          {n}
        </span>
        <h2 className="text-xl font-extrabold text-gray-900">{title}</h2>
      </div>
      <p className="mt-2 text-gray-700">{text}</p>
      {children && <div className="mt-3 rounded-xl bg-[#f7f3e8] p-3 text-sm">{children}</div>}
    </section>
  );
}

const field = "rounded-lg bg-white px-3 py-2 ring-1 ring-gray-300";

export default function RestoranRehberiPage() {
  return (
    <article className="mx-auto max-w-xl space-y-4 text-gray-800">
      <BackButton fallback="/restoran" />
      <h1 className="text-3xl font-extrabold text-[#0a4430]">Restoran rehberi</h1>
      <p className="text-gray-600">6 adımda Gurme. Resimler örnektir, ekranda göreceğin hâlin aynısı.</p>

      <Step n={1} title="İndirim aç" text="“İndirimlerim” sekmesine gir, bilgileri yaz, yayınla.">
        <div className="flex flex-wrap gap-2">
          <span className={field}>Cumartesi</span>
          <span className={field}>14:00 – 17:30</span>
          <span className={field}>%40</span>
          <span className={field}>20 kişilik yer</span>
        </div>
        <p className="mt-2">
          <span className="inline-block rounded-lg bg-[#ebb035] px-4 py-2 font-bold text-[#0a4430]">
            İndirimi yayınla
          </span>
        </p>
      </Step>

      <Step
        n={2}
        title="Her gün yeniden yazma"
        text="Aynı indirimleri tekrar yazmak yerine tek tıkla kopyala. Bu hafta Cumartesi 14:00 açıksa, gelecek Cumartesi 14:00 da açılır."
      >
        <div className="space-y-2">
          <p>
            <span className="inline-block rounded-lg bg-[#0a4430] px-3 py-1.5 font-bold text-white">
              Dünkü indirimlerimi bugün de aç
            </span>
          </p>
          <p>
            <span className="inline-block rounded-lg bg-[#0a4430] px-3 py-1.5 font-bold text-white">
              Bu haftaki indirimlerimi gelecek hafta da aç
            </span>
          </p>
        </div>
      </Step>

      <Step
        n={3}
        title="Rezervasyon gelince haber alırsın"
        text="Kayıtlı e-postana mail gelir (spam’a da bak). Panel açıksa kendiliğinden yenilenir ve ses çalar."
      >
        <div className="rounded-lg border border-[#ebb035] bg-[#fff8e6] p-3">
          <p className="font-bold text-[#0a4430]">Yeni rezervasyon geldi</p>
          <p className="text-gray-700">GRM-4821 · Ayşe · 4 kişi</p>
        </div>
      </Step>

      <Step
        n={4}
        title="Müşteri gelince indirimi hesapla"
        text="Müşteri kodunu gösterir. Üstteki kutuya kodu yaz, rezervasyonu bul, “İndirim hesapla”ya hesabı yaz."
      >
        <div className="space-y-2">
          <p className={field + " inline-block"}>GRM-4821</p>
          <div className="rounded-lg bg-white p-3 ring-1 ring-gray-300">
            <p className="text-gray-600">Hesap: 847 ₺</p>
            <p className="text-gray-600">İndirim (%30): 254,10 ₺</p>
            <p className="text-xl font-extrabold text-[#0a4430]">Ödenecek: 592,90 ₺</p>
          </div>
        </div>
      </Step>

      <Step
        n={5}
        title="Geldi mi, gelmedi mi?"
        text="Slot başlayınca iki düğme çıkar. Doğru işaretle: “Gelmedi” sadece slot bitince çıkar. İki kez “Gelmedi” olan müşteri 1 hafta yeni rezervasyon yapamaz."
      >
        <div className="flex gap-2">
          <span className="rounded-lg bg-[#0a4430] px-4 py-2 font-bold text-white">Geldi</span>
          <span className="rounded-lg bg-[#9b2c2c] px-4 py-2 font-bold text-white">Gelmedi</span>
        </div>
      </Step>

      <Step
        n={6}
        title="İptal kimde?"
        text="Rezervasyonu restoran iptal edemez. Müşteri, slot başlamadan 2 saate kadar kendisi iptal eder."
      />

      <section className="rounded-2xl bg-[#f7f3e8] p-5">
        <h2 className="text-lg font-bold">Takıldın mı?</h2>
        <p className="mt-1">
          Bize yaz, hemen dönelim.
          {SUPPORT_WHATSAPP && (
            <>
              {" "}
              <a
                href={whatsAppLink(SUPPORT_WHATSAPP, "Merhaba, Gurme restoran paneli hakkında yardım almak istiyorum.")}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#14664a] underline"
              >
                WhatsApp ile yaz
              </a>
            </>
          )}
        </p>
      </section>
    </article>
  );
}
