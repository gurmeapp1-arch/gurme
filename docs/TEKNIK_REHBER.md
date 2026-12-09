# Gurme teknik rehber (destek için)

Bu dosya, pilot sırasında bir sorun çıkınca hızlı teşhis için yazıldı. Önce "Sorun giderme" bölümüne bak.

## 1. Mimari
- **Ön yüz:** Next.js 16 (App Router), React 19, Tailwind 4, TypeScript. Vercel'e `main` dalına push ile otomatik yayınlanır.
- **Veri ve giriş:** Supabase (Postgres + Auth + Storage). Tarayıcı doğrudan Supabase'e konuşur; güvenlik RLS (satır yetkileri) ve SECURITY DEFINER fonksiyonlarıyla sağlanır.
- **E-posta:** Resend. (1) Supabase Auth mailleri özel SMTP ile, (2) `/api/bildirim` ve `/api/onay-bildirimi` Resend REST API ile.
- **DNS:** Cloudflare (gurmeye.com). **Saat dilimi:** sabit Türkiye saati (UTC+3, `Europe/Istanbul`).
- **Ortam değişkenleri (Vercel):** NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY (son ikisi gizli, sadece sunucu), isteğe bağlı NEXT_PUBLIC_SUPPORT_WHATSAPP. Biri eksikse e-posta API'leri sessizce `sent:false` döner, rezervasyon bozulmaz.

## 2. Roller ve sayfalar
- **diner (müşteri):** `/` keşfet, `/rezervasyon/restoran/[id]` restoran sayfası, `/rezervasyon/[slotId]` rezervasyon formu, `/rezervasyonlarim`, `/profil`.
- **restaurant:** `/restoran` panel (indirim aç, rezervasyonlar, Geldi/Gelmedi, profil/fotoğraf). Admin onaylamadan müşteriler restoranı görmez.
- **admin:** `/admin` (özet, restoran onayı, rezervasyonlar, yorumlar, kullanıcılar, CSV indirme, no-show izni).
- Herkese açık: `/giris`, `/kayit`, `/sifremi-unuttum`, `/sifre-yenile`, `/gizlilik`, `/kosullar`, `/restoran-rehberi`.

## 3. İş kuralları ve nerede uygulanır (sunucu = veritabanı fonksiyonu, kesin kural)
| Kural | Yer |
|---|---|
| Rezervasyon slot BİTİŞİNE kadar yapılabilir | `book_reservation` |
| Aynı slota aynı kişi tek aktif rezervasyon; kontenjan aşılamaz | `book_reservation` (slot satırı kilitlenir) |
| En fazla 2 aktif rezervasyon; 2 veya daha fazla "Gelmedi" olan, son gelmediği slotun bitişinden 1 hafta yeni rezervasyon yapamaz (admin izni `booking_override` ile muaf) | `book_reservation` + `no_show_block_until` (yama 10, 12) |
| Kişi sayısı 1–10 | tablo CHECK + `update_reservation_party` |
| Müşteri iptal/kişi sayısı değişikliği: slot başlangıcına 2 saat kala kapanır | `cancel_reservation`, `update_reservation_party` (yama 9) |
| Restoran rezervasyon iptal edemez | `cancel_reservation` yalnızca müşteri veya admin |
| Geldi: slot başlayınca; Gelmedi: slot BİTİNCE | `mark_attendance` (yama 11) + panel düğmeleri |
| Kademeli indirim: rezervasyon anındaki oran kilitlenir | `lock_reservation_discount` tetikleyicisi, `slot_discount_at` |
| Restoran onayı | `approve_restaurant` (admin) |
| Rezervasyon kodu `GRM-XXXX` | `book_reservation` |
Müşteriye dönük metinler indirimin "sakin saat" modelini açıklamaz (bilinçli karar).

## 4. Veritabanı özeti
Tablolar: profiles, restaurants, slots, reservations, reviews, favorites, restaurant_photos, bundles (özel teklifler, yama 14; yalnızca vitrin, rezervasyona bağlı değil). Görünümler: `slots_public` (müşteriye açık slot listesi, kalan kontenjan hesaplı), `reviews_public`, `restaurant_ratings`. Depolama: `restaurant-images` (herkese okunur, yazma yalnızca restoran sahibi, klasör = restoran id).
- `supabase/schema.sql` bir dışa aktarımdır ve yama 9 ve 10'dan ÖNCEDİR (içinde `update_reservation_party`, `booking_override` yok). Gerçek durum için `supabase/dogrulama.sql` çalıştırılır. Yamalar `patch_2..15.sql` sırayla uygulanmış olmalı.
- Yeni DB değişikliği = yeni `patch_N.sql`; Supabase SQL Editor'da çalıştırılır; Vercel yayını DB'yi değiştirmez.

## 5. Sorun giderme
- **"Rezervasyon yapılamıyor":** hata metni RPC'den gelir. Sık nedenler: slot bitti, kontenjan doldu, müşteri 2 aktif rezervasyonda, müşteri 2 kez gelmedi (admin > Kullanıcılar > izin ver), restoran onaylı değil.
- **Müşteri slotu görmüyor:** restoran `approved` mı? Slot bitmemiş mi? Restoran sayfası yalnızca bitmemiş ve son görünür günden önceki slotları gösterir (`lastVisibleDate`).
- **Restorana e-posta gelmedi:** Vercel > Logs'ta `/api/bildirim`; 3 neden: env eksik, Resend günlük 100 sınırı, rezervasyondan 2 dakikadan uzun süre sonra çağrı. Spam klasörü. Panelde rezervasyon her halükarda görünür.
- **Doğrulama/şifre maili gelmiyor:** Supabase > Authentication > SMTP ve Resend paneli (gönderim günlüğü). Şifre yenileme bağlantısı AYNI cihaz/tarayıcıda açılmalı.
- **Site açılmıyor/boş:** Vercel > Deployments son sürüm hata mı? Supabase projesi duraklatılmış olabilir (ücretsiz plan, 7 gün hareketsizlik) → supabase.com panelden Restore.
- **Geri alma:** Vercel > Deployments > önceki başarılı sürüm > Promote to Production. DB yamaları geri alınmaz; yeni yama yazılır.
- **Yedek:** Admin > CSV indir (haftada bir). Ücretsiz planda otomatik yedek garantisi doğrulanmadı.

## 6. Bilinen sınırlar
- (Yama 13 ile kapatıldı) Rezervasyonu olan slotun tarih/saati ve kontenjanı alt sınırı tetikleyiciyle korunur.
- Rezervasyon bildirimi mükerrer korumasi yalnızca 2 dakikalık zaman kontrolü.
- `party_size` rezervasyondaki kişi sayısıdır, gerçekte gelen sayı değildir.
- Gerçek hesap tutarı uygulamada yok (indirim kasada kodla uygulanır).
