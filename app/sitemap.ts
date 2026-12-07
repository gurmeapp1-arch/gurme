import type { MetadataRoute } from "next";

const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://gurmeye.com").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/kayit", "/giris", "/gizlilik", "/kosullar"].map((p) => ({
    url: `${base}${p}`,
  }));
}
