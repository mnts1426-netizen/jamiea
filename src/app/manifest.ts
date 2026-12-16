import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

/** Lets students install the site on their phone's home screen like an app, with shortcuts to the pages they open most. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name,
    short_name: BRAND.name,
    description: "موادك وملفاتك وجدولك ومراجعتك في مكان واحد",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    dir: "rtl",
    lang: "ar",
    background_color: "#f2f1ee",
    theme_color: "#2f5bff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "جدول اليوم", short_name: "اليوم", url: "/schedule", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "المراجعة", short_name: "مراجعة", url: "/review", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "المهام", short_name: "المهام", url: "/tasks", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "المساعد", short_name: "المساعد", url: "/assistant", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
