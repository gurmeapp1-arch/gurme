import BackButton from "@/components/BackButton";
import { SUPPORT_WHATSAPP, whatsAppLink } from "@/lib/config";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Restoran rehberi | Gurme",
};

const steps: { title: string; body: string }[] = [
  {
    title: "1. İndirim aç",
    body:
      "Panelde “İndirimlerim” sekmesine gir. Tarihi, saat aralığını, indirim oranını ve kaç kişilik yer ayırdığını yaz, “İndirimi yayınla”ya bas. Müşteriler hemen görür. Aynı saatleri her gün yeniden yazmak istemezsen “Hızlı kopyala” ile dünün slotlarını bugüne ya da bu haftayı gelecek haftaya tek tıkla açabilirsin. “Her hafta tekrarla” ile de haftalık düzen kurabilirsin.",
  },
  {
    title: "2. İndirim zamanla azalsın",
    body:
      "Bu kutuyu işaretlersen sadece başlangıç indirimini yazarsın. İndirim, slota yaklaştıkça sistem tarafından iki kez düşer. Müşteri rezervasyon yaptığı andaki oranı alır, sonradan değişmez.",
  },
  {
    title: "3. Rezervasyon gelince",
    body:
      "Yeni rezervasyon geldiğinde kayıt olduğun e-posta adresine mail gelir, spam klasörüne de bak. Panel açıksa kendiliğinden yenilenir ve kısa bir ses çalar. “Bildirimleri aç” düğmesine basarsan tarayıcı bildirimi de alırsın.",
  },
  {
    title: "4. Müşteri geldiğinde",
    body:
      "Müşteri rezervasyon kodunu (örn. GRM-4821) gösterir. Panelin üstündeki arama kutusuna kodu, adı ya da telefonu yazarak rezervasyonu hemen bulabilirsin. Rezervasyonun altındaki “İndirim hesapla”ya hesap tutarını yazarsan indirimi ve ödenecek tutarı görürsün. İndirimi kasada sen uygularsın, uygulama üzerinden ödeme alınmaz.",
  },
  {
    title: "5. Geldi / Gelmedi",
    body:
      "Slot başladıktan sonra rezervasyonun yanında “Geldi” ve “Gelmedi” düğmeleri çıkar. Lütfen doğru işaretle. İki kez “Gelmedi” işaretlenen müşteri yeni rezervasyon yapamaz, bu yüzden emin olmadan basma.",
  },
  {
    title: "6. İptal ve değişiklik",
    body:
      "Rezervasyonu restoran iptal edemez. Müşteri, slot başlamadan 2 saate kadar kendisi iptal edebilir ya da kişi sayısını değiştirebilir. Sen sadece kontenjanı düzenleyebilirsin: slotun yanındaki “Kontenjanı düzenle” ile yer sayısını azaltabilirsin, ama mevcut rezervasyonların altına düşürülemez.",
  },
];

export default function RestoranRehberiPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-6 text-gray-800">
      <BackButton fallback="/restoran" />
      <h1 className="text-3xl font-extrabold text-[#0a4430]">Restoran rehberi</h1>
      <p>Gurme panelini kullanmak için bilmen gereken her şey, altı adımda.</p>

      {steps.map((s) => (
        <section key={s.title} className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
          <h2 className="text-lg font-bold">{s.title}</h2>
          <p className="mt-1">{s.body}</p>
        </section>
      ))}

      <section className="rounded-xl bg-[#f7f3e8] p-5">
        <h2 className="text-lg font-bold">Takıldığın bir şey mi var?</h2>
        <p className="mt-1">
          Bize yaz, en kısa sürede dönelim.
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
