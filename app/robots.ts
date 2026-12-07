import type { MetadataRoute } from "next";

const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://gurmeye.com").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/restoran", "/api", "/profil", "/rezervasyonlarim"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
