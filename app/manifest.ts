import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gurme",
    short_name: "Gurme",
    description: "İndirimli restoran ve kafe rezervasyonu",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f3e8",
    theme_color: "#0a4430",
    lang: "tr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
