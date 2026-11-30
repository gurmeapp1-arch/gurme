import { createClient } from "@supabase/supabase-js";

// Yönetici bir restoranı onaylayınca restoranın giriş e-postasına "onaylandın" maili gönderir.
// Yalnızca yöneticinin oturumuyla çağrılabilir. Anahtarlar yoksa sessizce hiçbir şey yapmaz.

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
    const restaurantId = typeof body.restaurantId === "string" ? body.restaurantId : "";
    if (!token || !restaurantId) return Response.json({ sent: false }, { status: 400 });

    // İsteği yapan yönetici mi?
    const asUser = createClient(url, anon, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });
    const { data: u } = await asUser.auth.getUser(token);
    if (!u?.user) return Response.json({ sent: false }, { status: 401 });
    const { data: isAdmin } = await asUser.rpc("is_admin");
    if (isAdmin !== true) return Response.json({ sent: false }, { status: 403 });

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { data: rest } = await admin
      .from("restaurants")
      .select("name, owner_id, approved")
      .eq("id", restaurantId)
      .maybeSingle();
    if (!rest || !rest.approved) return Response.json({ sent: false });
    const { data: owner } = await admin.auth.admin.getUserById(rest.owner_id);
    const to = owner?.user?.email;
    if (!to) return Response.json({ sent: false });

    const html = `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f2937">
  <h2 style="color:#0a4430;margin:0 0 16px">Restoranın onaylandı</h2>
  <p style="margin:0 0 12px"><b>${esc(rest.name)}</b> artık Gurme'de yayında. Giriş yapıp ilk indirimini açabilirsin:</p>
  <ol style="margin:0 0 16px;padding-left:20px;line-height:1.6">
    <li>Panelde "İndirimlerim" sekmesine gir.</li>
    <li>Tarih, saat, indirim oranı ve kaç kişilik yer ayırdığını yaz.</li>
    <li>"İndirimi yayınla"ya bas. Müşteriler hemen görür.</li>
  </ol>
  <p style="margin:20px 0">
    <a href="https://gurmeye.com/restoran" style="background:#0a4430;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Panele git</a>
  </p>
  <p style="font-size:14px;color:#6b7280">Kısa rehber: <a href="https://gurmeye.com/restoran-rehberi" style="color:#14664a">gurmeye.com/restoran-rehberi</a></p>
  <p style="font-size:13px;color:#6b7280">Gurme · gurmeye.com</p>
</div>`;

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Gurme <noreply@gurmeye.com>",
        to: [to],
        subject: "Restoranın onaylandı, indirim açabilirsin",
        html,
      }),
    });
    return Response.json({ sent: r.ok });
  } catch {
    return Response.json({ sent: false });
  }
}
