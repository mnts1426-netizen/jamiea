import { SITE_THEME } from "@/lib/look";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { BRAND } from "@/lib/brand";
import { APPEARANCE_SCRIPT } from "@/lib/appearance-script";
import { AppearanceProvider } from "@/components/Appearance";
import { InAppBrowserNotice, OldBrowserNotice } from "@/components/DeviceHints";

const DESCRIPTION = "لخّص ملفاتك، اختبر نفسك، وركّز. منصة دراسية مجانية لكل الطلاب.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://jamiea.vercel.app"),
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
  description: DESCRIPTION,
  applicationName: BRAND.name,
  openGraph: { type: "website", locale: "ar_SA", siteName: BRAND.name, title: `${BRAND.name}: ذاكر بذكاء، مو بتعب`, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: BRAND.name, description: DESCRIPTION },
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: { apple: "/icon-192.png" },
};

/* Fills the whole phone screen, notch included (the layout pads itself with the safe areas),
   and colours the phone's status bar to match the page. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f1ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141518" },
  ],
};

/* No saved mode means the platform's own (SITE_THEME); "system" follows the device. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t===null)t="${SITE_THEME}";if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" data-theme="light" suppressHydrationWarning>
      <head>
        {/* Sets light/dark before the first paint: the saved choice, else the device setting. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* The student's own look from "مظهري": colour, font, size, corners and effects. */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <Providers>
          <AppearanceProvider>
            <InAppBrowserNotice />
            <OldBrowserNotice />
            {children}
          </AppearanceProvider>
        </Providers>
      </body>
    </html>
  );
}
