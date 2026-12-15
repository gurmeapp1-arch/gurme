import RoleGuard from "@/components/RoleGuard";

// Asıl rezervasyon (saat ayırma) adımını sadece müşteri hesapları görür.
export default function RezervasyonIdLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard roles={["diner"]}>{children}</RoleGuard>;
}
