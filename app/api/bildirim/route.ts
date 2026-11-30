import { createClient } from "@supabase/supabase-js";

// Yeni rezervasyon olunca restorana e-posta gönderir.
// Müşterinin tarayıcısı rezervasyondan hemen sonra burayı çağırır (Authorization: Bearer <oturum>).
// Anahtarlar yoksa sessizce hiçbir şey yapmaz; rezervasyonu asla bozmaz.

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function POST(req: Request) {
  try {
    const resendKey = process.env.RESEND_API_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!resendKey || !serviceKey || !url || !anon) return Response.json({ sent: false });

    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const body = await req.json().catch(() => ({}));
    const reservationId = typeof body.reservationId === "string" ? body.reservationId : "";
    if (!token || !reservationId) return Response.json({ sent: false }, { status: 400 });

    // 1) İsteği yapan giriş yapmış kullanıcı mı ve bu rezervasyon onun mu?
    const asUser = createClient(url, anon, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });
    const { data: u } = await asUser.auth.getUser(token);
    if (!u?.user) return Response.json({ sent: false }, { status: 401 });

    const { data: rv } = await asUser
      .from("reservations")
      .select("id, code, party_size, reservation_name, phone, status, created_at, discount_percent, slot_id")
      .eq("id", reservationId)
      .eq("user_id", u.user.id)
      .maybeSingle();
    if (!rv || rv.status === "cancelled") return Response.json({ sent: false });

    // Yalnızca yeni oluşmuş rezervasyon için (tekrar tekrar mail atılmasın)
    if (Date.now() - new Date(rv.created_at).getTime() > 2 * 60 * 1000)
      return Response.json({ sent: false });

    // 2) Restoran ve sahibinin e-postası (servis anahtarı yalnızca sunucuda)
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { data: slot } = await admin
      .from("slots")
      .select("slot_date, start_time, end_time, restaurant_id")
      .eq("id", rv.slot_id)
      .maybeSingle();
    if (!slot) return Response.json({ sent: false });
    const { data: rest } = await admin
      .from("restaurants")
      .select("name, owner_id, address, district")
      .eq("id", slot.restaurant_id)
      .maybeSingle();
    if (!rest) return Response.json({ sent: false });
    const { data: owner } = await admin.auth.admin.getUserById(rest.owner_id);
    const to = owner?.user?.email;

    const hm = (t: string) => t.slice(0, 5);
    const day = new Date(`${slot.slot_date}T12:00:00+03:00`).toLocaleDateString("tr-TR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Europe/Istanbul",
    });
    const when = `${day}, ${hm(slot.start_time)}–${hm(slot.end_time)}`;
    const disc = rv.discount_percent != null ? `%${rv.discount_percent}` : "";

    const html = `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f2937">
  <h2 style="color:#0a4430;margin:0 0 16px">Yeni rezervasyon</h2>
  <p style="margin:0 0 12px">${esc(rest.name)} için yeni bir rezervasyon geldi.</p>
  <table style="border-collapse:collapse;width:100%;font-size:15px">
    <tr><td style="padding:6px 0;color:#6b7280">Zaman</td><td style="padding:6px 0"><b>${esc(when)}</b></td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Kişi sayısı</td><td style="padding:6px 0"><b>${rv.party_size}</b></td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Rezervasyon adı</td><td style="padding:6px 0">${esc(rv.reservation_name)}</td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Telefon</td><td style="padding:6px 0">${esc(rv.phone)}</td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Kod</td><td style="padding:6px 0"><b>${esc(rv.code)}</b></td></tr>
    ${disc ? `<tr><td style="padding:6px 0;color:#6b7280">İndirim</td><td style="padding:6px 0">${disc}</td></tr>` : ""}
  </table>
  <p style="margin:20px 0">
    <a href="https://gurmeye.com/restoran" style="background:#0a4430;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Panele git</a>
  </p>
  <p style="font-size:13px;color:#6b7280">Gurme · gurmeye.com</p>
</div>`;

    const send = (toAddr: string, subject: string, htmlBody: string) =>
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "Gurme <noreply@gurmeye.com>",
          to: [toAddr],
          subject,
          html: htmlBody,
        }),
      });

    // Müşteriye onay maili
    const place = [rest.name, rest.district, rest.address].filter(Boolean).join(", ");
    const custHtml = `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f2937">
  <h2 style="color:#0a4430;margin:0 0 16px">Rezervasyonun alındı</h2>
  <p style="margin:0 0 12px">${esc(rest.name)} için rezervasyonun hazır. Restorana giderken bu kodu göstermen yeterli.</p>
  <p style="margin:16px 0;font-size:28px;font-weight:bold;letter-spacing:2px;color:#0a4430">${esc(rv.code)}</p>
  <table style="border-collapse:collapse;width:100%;font-size:15px">
    <tr><td style="padding:6px 0;color:#6b7280">Zaman</td><td style="padding:6px 0"><b>${esc(when)}</b></td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Kişi sayısı</td><td style="padding:6px 0">${rv.party_size}</td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Yer</td><td style="padding:6px 0">${esc(place)}</td></tr>
    ${disc ? `<tr><td style="padding:6px 0;color:#6b7280">İndirim</td><td style="padding:6px 0">${disc} (hesap öderken uygulanır)</td></tr>` : ""}
  </table>
  <p style="margin:16px 0;font-size:14px;color:#6b7280">Planın değişirse rezervasyonunu başlangıca 2 saat kalana kadar iptal edebilir veya kişi sayısını değiştirebilirsin.</p>
  <p style="margin:20px 0">
    <a href="https://gurmeye.com/rezervasyonlarim" style="background:#0a4430;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Rezervasyonlarım</a>
  </p>
  <p style="font-size:13px;color:#6b7280">Gurme · gurmeye.com</p>
</div>`;

    const jobs: Promise<Response>[] = [];
    if (to)
      jobs.push(send(to, `Yeni rezervasyon: ${rv.party_size} kişi, ${when}`, html));
    if (u.user.email)
      jobs.push(send(u.user.email, `Rezervasyonun alındı: ${rv.code}`, custHtml));
    const results = await Promise.allSettled(jobs);
    const ok = results.some((x) => x.status === "fulfilled" && x.value.ok);
    return Response.json({ sent: ok });
  } catch {
    return Response.json({ sent: false });
  }
}
