import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { BRAND } from "@/lib/brand";
import { APPEARANCE_SCRIPT } from "@/lib/appearance-script";
import { AppearanceProvider } from "@/components/Appearance";

export const metadata: Metadata = {
  title: BRAND.name,
  description: BRAND.tagline,
};

const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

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
          <AppearanceProvider>{children}</AppearanceProvider>
        </Providers>
      </body>
    </html>
  );
}
