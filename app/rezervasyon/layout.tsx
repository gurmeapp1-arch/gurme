// Restoran sayfası (/rezervasyon/restoran/...) giriş yapmadan da görülebilir;
// sadece asıl rezervasyon adımı (/rezervasyon/[id]) müşteri girişi ister.
// O yüzden burada genel bir RoleGuard yok, koruma /rezervasyon/[id]/layout.tsx'te.
export default function RezervasyonLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
