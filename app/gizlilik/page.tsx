import BackButton from "@/components/BackButton";
import type { Metadata } from "next";
import { CONTACT_EMAIL, KVKK_VERSION } from "@/lib/config";

export const metadata: Metadata = {
  title: "Gizlilik ve KVKK | Gurme",
};

type Row = [string, string, string];

const C = "Sözleşmenin kurulması veya ifasıyla doğrudan ilgili olmak kaydıyla işlemenin gerekli olması, m. 5/2-c";
const F = "Temel hak ve özgürlüklerinize zarar vermemek kaydıyla veri sorumlusunun meşru menfaati için işlemenin zorunlu olması, m. 5/2-f";
const CC = "Veri sorumlusunun hukuki yükümlülüğünü yerine getirmesi için işlemenin zorunlu olması, m. 5/2-ç";
const E = "Bir hakkın tesisi, kullanılması veya korunması için işlemenin zorunlu olması, m. 5/2-e";

const dinerRows: Row[] = [
  ["Ad, soyad, e-posta adresi, kimlik doğrulama ve oturum bilgileri", "Hesabınızı oluşturmak, hesabınıza giriş yapmanızı sağlamak ve oturumunuzu yönetmek", C],
  ["Rezervasyon adı, telefon numarası, restoran, tarih, saat, kişi sayısı, rezervasyon kodu ve durum bilgisi", "Rezervasyonu oluşturmak, restorana iletmek, değiştirmek veya iptal etmek ve rezervasyonla ilgili gerekli iletişimi sağlamak", C],
  ["Favori restoran bilgileri", "Seçtiğiniz restoranları hesabınızda kaydetmek ve göstermek", "Talep ettiğiniz hesap işlevinin sunulması için işlemenin gerekli olması, m. 5/2-c"],
  ["Yorum, puan, ilgili restoran ve yayımlama tercihi", "Gönderdiğiniz yorum ve puanı talebiniz doğrultusunda yayımlamak ve yönetmek", "Talep ettiğiniz yorum işlevinin sunulması için işlemenin gerekli olması, m. 5/2-c"],
  ["Adınızın ilk kısmı", "Adınızın ilk kısmını, yorum yazarken yaptığınız tercih doğrultusunda yorumunuzla birlikte herkese açık göstermek", "Açık rızanızın bulunması, m. 5/1"],
  ["Restoranın bildirdiği “gelmedi” kaydı, ilgili rezervasyon bilgileri ve itiraz kayıtları", "Tekrarlanan rezervasyona gelmeme durumlarını değerlendirmek, rezervasyon kapasitesini korumak ve kısıtlamaya ilişkin itirazları incelemek", F],
  ["Destek talebiniz, iletişim bilgileriniz ve taleple ilgili hesap veya rezervasyon kayıtları", "Hesap ve rezervasyon desteği sağlamak ve talebinizi yanıtlamak", "Sözleşmenin ifasıyla doğrudan ilgili olmak kaydıyla işlemenin gerekli olması, m. 5/2-c"],
  ["Oturum kayıtları ve barındırma sağlayıcısının tuttuğu standart sunucu kayıtları (IP adresi gibi)", "Yetkisiz erişimi tespit etmek ve platformun güvenliğini sağlamak", F],
  ["Aydınlatmanın sunulmasına ilişkin kayıtlar (onayladığınız sürüm ve tarih)", "Aydınlatma yükümlülüğünün yerine getirildiğini belgelemek", CC],
  ["KVKK başvuru bilgileri ve talebin incelenmesi için gerekli kayıtlar", "İlgili kişi başvurularını değerlendirmek ve yanıtlamak", CC],
  ["Yetkili makamın talebiyle ilgili kayıtlar", "Usulüne uygun resmi talepleri karşılamak", CC],
  ["Uyuşmazlıkla ilgili hesap, rezervasyon veya iletişim kayıtları", "Hukuki bir talebi ileri sürmek, bir talebe karşı savunma yapmak veya bir hakkı korumak", E],
];

const restRows: Row[] = [
  ["Gerçek kişi işletmecinin adı, soyadı, telefon numarası, e-posta adresi, işletme ve başvuru bilgileri", "Başvuruyu değerlendirmek, iş birliği görüşmelerini yürütmek, restoran hesabını açmak ve iş birliğini yürütmek", C],
  ["Restoran adına hareket eden yetkili veya çalışanın adı, soyadı, iletişim ve hesap bilgileri", "Yetkili kişiyle iletişim kurmak, restoran paneline erişimi yönetmek ve iş birliğini yürütmek", F],
  ["Gerçek kişi işletmeciyle ilişkilendirilebilen işletme adı, türü, ilçe ve adres, işletme telefonu, çalışma saatleri, menü ve sosyal medya bağlantıları ile işletme fotoğrafları", "İşletme profilini oluşturmak, güncellemek ve profil bilgilerini Gurme ziyaretçilerine göstermek", "Sözleşmenin ifasıyla doğrudan ilgili olmak kaydıyla işlemenin gerekli olması, m. 5/2-c"],
  ["Aydınlatmanın sunulmasına ilişkin kayıtlar (onayladığınız sürüm ve tarih)", "Aydınlatma yükümlülüğünün yerine getirildiğini belgelemek", CC],
  ["KVKK başvuru bilgileri ile başvurunun veya yetkili makam talebinin incelenmesi için gerekli kayıtlar", "KVKK başvurularını yanıtlamak ve yetkili makamların usulüne uygun taleplerini karşılamak", CC],
  ["Uyuşmazlıkla ilgili başvuru, hesap ve iletişim kayıtları", "Hukuki bir talebi ileri sürmek, bir talebe karşı savunma yapmak veya bir hakkı korumak", E],
];

const rights = [
  "Kişisel verilerinizin işlenip işlenmediğini öğrenme.",
  "Kişisel verileriniz işlenmişse buna ilişkin bilgi talep etme.",
  "Kişisel verilerinizin işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme.",
  "Kişisel verilerinizin yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme.",
  "Eksik veya yanlış işlenen kişisel verilerinizin düzeltilmesini isteme.",
  "KVKK’nın 7. maddesinde öngörülen şartlar oluştuğunda kişisel verilerinizin silinmesini veya yok edilmesini isteme.",
  "Düzeltme, silme veya yok etme işlemlerinin kişisel verilerinizin aktarıldığı üçüncü kişilere bildirilmesini isteme.",
  "İşlenen verilerinizin münhasıran otomatik sistemler aracılığıyla analiz edilmesi sonucunda aleyhinize bir sonuç ortaya çıkmasına itiraz etme.",
  "Kişisel verilerinizin kanuna aykırı işlenmesi nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme.",
];

function Table({ rows }: { rows: Row[] }) {
  return (
    <div className="mt-3 space-y-3">
      {rows.map(([veri, amac, sebep]) => (
        <div key={veri} className="rounded-xl bg-[#f7f3e8] p-3 text-sm">
          <p className="font-semibold">{veri}</p>
          <p className="mt-1"><span className="text-gray-600">Amaç:</span> {amac}</p>
          <p className="mt-1"><span className="text-gray-600">Hukuki sebep:</span> {sebep}</p>
        </div>
      ))}
    </div>
  );
}

function Recipients({ rows }: { rows: [string, string][] }) {
  return (
    <div className="mt-3 space-y-3">
      {rows.map(([alici, kapsam]) => (
        <div key={alici} className="rounded-xl bg-[#f7f3e8] p-3 text-sm">
          <p className="font-semibold">{alici}</p>
          <p className="mt-1">{kapsam}</p>
        </div>
      ))}
    </div>
  );
}

function Rights() {
  return (
    <>
      <p className="mt-2">
        KVKK’nın 11. maddesi uyarınca veri sorumlusuna başvurarak aşağıdaki haklarınızı kullanabilirsiniz.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {rights.map((r) => <li key={r}>{r}</li>)}
      </ul>
      <p className="mt-3">
        Başvurunuzu yazılı olarak <a className="font-semibold underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{" "}
        adresine, Gurme sisteminde kayıtlı e-posta adresinizden iletebilirsiniz. Veri Sorumlusuna Başvuru Usul ve
        Esasları Hakkında Tebliğ’de öngörülen diğer yöntemler de kullanılabilir. Hesabınızı silmek istediğinizde de
        aynı adrese yazabilirsiniz.
      </p>
      <p className="mt-2">
        Başvurunuz, talebin niteliğine göre en kısa sürede ve en geç otuz gün içinde ücretsiz olarak sonuçlandırılır.
        İşlemin ayrıca bir maliyet gerektirmesi hâlinde Kişisel Verileri Koruma Kurulunun belirlediği tarifeye göre
        ücret alınabilir.
      </p>
    </>
  );
}

const abroadDiner =
  "Hizmetin sağlandığı Supabase, Vercel ve Resend’in sunucuları yurt dışında (Avrupa Birliği ve/veya Amerika Birleşik Devletleri) bulunabilir. Bu sağlayıcılarla paylaşılan veriler; ad soyad, e-posta adresi, telefon numarası, rezervasyon bilgileri, yorum ve puanlar ile oturum ve sunucu kayıtlarıdır. Aktarımın amacı hesabın, rezervasyonların ve e-posta bildirimlerinin çalıştırılmasıdır. Aktarım, KVKK’nın 9. maddesinde öngörülen güvencelerden biri kapsamında gerçekleştirilir; ayrıntılı bilgi için bize başvurabilirsiniz.";
const abroadRest =
  "Hizmetin sağlandığı Supabase, Vercel ve Resend’in sunucuları yurt dışında (Avrupa Birliği ve/veya Amerika Birleşik Devletleri) bulunabilir. Bu sağlayıcılarla paylaşılan veriler; başvuru ve hesap bilgileriniz, işletme profili bilgileri, yüklenen görseller ve e-posta adresinizdir. Aktarımın amacı başvurunun, hesabın, profilin ve e-posta bildirimlerinin çalıştırılmasıdır. Aktarım, KVKK’nın 9. maddesinde öngörülen güvencelerden biri kapsamında gerçekleştirilir; ayrıntılı bilgi için bize başvurabilirsiniz.";

export default function GizlilikPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-10 text-gray-800">
      <BackButton fallback="/" />
      <h1 className="text-3xl font-extrabold text-[#0a4430]">Gizlilik ve KVKK</h1>
      <nav className="flex flex-wrap gap-2 text-sm">
        <a href="#musteri" className="rounded-full bg-[#f7f3e8] px-3 py-1 font-semibold underline">Müşteriler için</a>
        <a href="#restoran" className="rounded-full bg-[#f7f3e8] px-3 py-1 font-semibold underline">Restoranlar için</a>
      </nav>

      <div id="musteri" className="space-y-6 scroll-mt-4">
        <h2 className="text-2xl font-extrabold text-[#0a4430]">
          Kullanıcı Kişisel Verilerinin İşlenmesine İlişkin Aydınlatma Metni
        </h2>

        <section>
          <h3 className="text-lg font-bold">1. Veri sorumlusu</h3>
          <p className="mt-1">
            Gurmeye.com üzerinden sunulan Gurme hizmeti kapsamında kişisel verileriniz, 6698 sayılı Kişisel
            Verilerin Korunması Kanunu (“KVKK”) uyarınca veri sorumlusu Gurme işletmecisi tarafından işlenir.
            İletişim: {CONTACT_EMAIL}
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold">2. Kişisel verilerin toplanma yöntemi</h3>
          <p className="mt-1">
            Kişisel verileriniz, hesap açma ve giriş ekranları, rezervasyon, favori ve yorum işlemleri ile
            WhatsApp ve e-posta destek kanalları üzerinden elektronik ortamda, tamamen veya kısmen otomatik
            yollarla elde edilir. Rezervasyona katılım durumunuz rezervasyon yaptığınız restoran tarafından Gurme
            sistemine kaydedilir. Oturum ve sunucu kayıtları platformun teknik sistemleri üzerinden elde edilir.
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold">3. Kişisel verilerin işlenme amaçları ve hukuki sebepleri</h3>
          <Table rows={dinerRows} />
        </section>

        <section>
          <h3 className="text-lg font-bold">4. Rezervasyona gelmeme kaydı ve otomatik değerlendirme</h3>
          <p className="mt-1">
            Rezervasyon yaptığınız restoran, rezervasyona katılım durumunuzu Gurme sisteminde işaretler. Hesabınızda
            iki rezervasyonunuz “gelmedi” olarak kaydedildiğinde sistem yeni rezervasyon oluşturmanızı otomatik olarak
            sınırlar. Kısıtlama, son gelmediğiniz rezervasyonun bitişinden itibaren 1 hafta sürer ve süre dolunca kendiliğinden sona erer; Gurme yetkilisi gerekirse daha erken de kaldırabilir.
          </p>
          <p className="mt-2">
            Kısıtlamanın gerekçesi, yeni rezervasyon yapmak istediğinizde ekranda size bildirilir. Kaydın hatalı
            olduğunu düşünüyorsanız veya kararın yeniden incelenmesini istiyorsanız Gurme WhatsApp destek hattından ya
            da {CONTACT_EMAIL} adresinden başvurabilirsiniz. Gurme yetkilisi ilgili kayıtları ve açıklamanızı
            inceler. İnceleme sonucunda hatalı kayıt düzeltilir ve koşulları ortadan kalkan kısıtlama kaldırılır.
            KVKK kapsamındaki başvuru haklarınız saklıdır.
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold">5. Kişisel verilerin aktarılması</h3>
          <Recipients
            rows={[
              ["Rezervasyon yaptığınız restoran", "Rezervasyonun karşılanması için rezervasyon adınız ve ilgili rezervasyon bilgileri paylaşılır. Telefon numaranız, rezervasyonla ilgili iletişim kurulabilmesi için restorana gösterilir."],
              ["Altyapı ve iletişim hizmeti sağlayıcıları", "Supabase ile veritabanı, kimlik doğrulama ve dosya depolama hizmetleri; Vercel ile barındırma hizmetleri; Resend ile e-posta gönderim hizmetleri (şifre sıfırlama ve bildirim e-postaları) kapsamında, hizmetin gerektirdiği veriler paylaşılır."],
              ["Yetkili kamu kurum ve kuruluşları", "Kanuni yükümlülüklerin yerine getirilmesi için gerekli bilgiler, yetkili makamın usulüne uygun talebiyle ve talebin kapsamıyla sınırlı olarak paylaşılır."],
              ["Platform ziyaretçileri", "Yayımlamayı seçtiğiniz yorum ve puan herkese açık gösterilir. Adınızın ilk kısmı, yorum yazarken adınızla görünmeyi seçtiğinizde yorumla birlikte yayımlanır."],
            ]}
          />
          <p className="mt-3">Yurt içindeki aktarımlar, KVKK’nın 8. maddesindeki şartlara uygun olarak gerçekleştirilir.</p>
          <p className="mt-2"><span className="font-semibold">Yurt dışına aktarım.</span> {abroadDiner}</p>
        </section>

        <section>
          <h3 className="text-lg font-bold">6. Saklama ve imha</h3>
          <p className="mt-1">
            Hesap bilgileri, hesap hizmetinin sunulması için gerekli olduğu süre boyunca saklanır. Rezervasyon
            kayıtları, işlemin kapanmasından itibaren iki yıl boyunca saklanır. “Gelmedi” kayıtları, iki yıllık saklama
            süresi boyunca otomatik değerlendirmede dikkate alınır. Kısıtlama ve itirazın incelenmesi için gerekli
            kayıtlar iki yıl boyunca tutulur.
          </p>
          <p className="mt-2">
            Hesap kapatıldığında veya işleme sebepleri ortadan kalktığında kişisel veriler silinir, yok edilir veya
            anonim hâle getirilir. Kanuni yükümlülüğün yerine getirilmesi ya da bir hakkın tesisi, kullanılması veya
            korunması için saklanması gereken veriler, ilgili amaç ve süreyle sınırlı olarak muhafaza edilir.
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold">7. Haklarınız ve başvuru</h3>
          <Rights />
        </section>
        <p className="text-xs text-gray-500">Sürüm {KVKK_VERSION}</p>
      </div>

      <div id="restoran" className="space-y-6 scroll-mt-4 border-t pt-8">
        <h2 className="text-2xl font-extrabold text-[#0a4430]">
          Restoran Başvurusu ve Hesap Yönetimi Aydınlatma Metni
        </h2>

        <section>
          <h3 className="text-lg font-bold">1. Veri sorumlusu</h3>
          <p className="mt-1">
            Gurmeye.com üzerinden yürütülen restoran iş birliği başvuruları, restoran hesabının yönetimi ve işletme
            profilinin yayımlanması kapsamında kişisel verileriniz, 6698 sayılı Kişisel Verilerin Korunması Kanunu
            (“KVKK”) uyarınca veri sorumlusu Gurme işletmecisi tarafından işlenir. İletişim: {CONTACT_EMAIL}
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold">2. Kişisel verilerin toplanma yöntemi</h3>
          <p className="mt-1">
            Kişisel verileriniz, restoran başvuru formu, hesap ve profil ekranları, dosya yükleme alanları ile
            e-posta ve WhatsApp iletişim kanalları üzerinden elektronik ortamda, tamamen veya kısmen otomatik
            yollarla elde edilir. Restoran adına hareket eden yetkili veya çalışanın bilgileri işletme tarafından
            bildirildiğinde, söz konusu bilgiler ilgili işletmeden elde edilir.
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold">3. Kişisel verilerin işlenme amaçları ve hukuki sebepleri</h3>
          <Table rows={restRows} />
        </section>

        <section>
          <h3 className="text-lg font-bold">4. Kişisel verilerin aktarılması ve işletme profilinde gösterilmesi</h3>
          <Recipients
            rows={[
              ["Gurme ziyaretçileri", "Restoranın tanıtılması ve ziyaretçilerin restoran hakkında bilgi edinmesi için işletme profilinde işletme adı, türü, ilçe, adres, açıklama, çalışma ve slot bilgileri, logo ve fotoğraflar, puan ve yorumlar herkese açık olarak yayımlanır."],
              ["Altyapı ve iletişim hizmeti sağlayıcıları", "Başvuru formunun çalıştırılması, hesap bilgilerinin saklanması, profilin barındırılması ve başvuruya dönüş yapılması için Supabase (veritabanı, kimlik doğrulama, dosya depolama), Vercel (barındırma) ve Resend (e-posta gönderimi) ile hizmetin gerektirdiği veriler paylaşılır."],
              ["Yetkili kamu kurum ve kuruluşları", "Kanuni yükümlülüklerin yerine getirilmesi için gerekli veriler, yetkili makamın usulüne uygun talebiyle ve talebin kapsamıyla sınırlı olarak paylaşılır."],
              ["Gurme yönetimi", "Restoran hesabını yönetmek için alınan yetkili adı ve e-posta adresi, başvurunun onaylanması, hesabın yönetimi ve sizinle iletişim kurulması amacıyla yalnızca Gurme yönetimi tarafından kullanılır."],
            ]}
          />
          <p className="mt-3">Yurt içindeki aktarımlar, KVKK’nın 8. maddesindeki şartlara uygun olarak gerçekleştirilir.</p>
          <p className="mt-2"><span className="font-semibold">Yurt dışına aktarım.</span> {abroadRest}</p>
        </section>

        <section>
          <h3 className="text-lg font-bold">5. Saklama ve imha</h3>
          <p className="mt-1">
            Restoran başvuru kayıtları, başvuruyu değerlendirmek ve sonucunu bildirmek için gerekli süre boyunca
            saklanır. Restoran hesabı ve işletme profiliyle ilgili kişisel veriler, iş birliğinin yürütülmesi için
            gerekli süre boyunca işlenir. İşleme sebepleri ortadan kalktığında kişisel veriler silinir, yok edilir
            veya anonim hâle getirilir. Kanuni yükümlülük veya bir hakkın tesisi, kullanılması ya da korunması için
            gerekli kayıtlar ilgili amaç ve süreyle sınırlı olarak saklanır.
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold">6. Haklarınız ve başvuru</h3>
          <Rights />
        </section>
        <p className="text-xs text-gray-500">Sürüm {KVKK_VERSION}</p>
      </div>
    </article>
  );
}
