import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { adminDb } from "@/lib/server/firebase-admin";
import { BRAND } from "@/lib/brand";

/* The link preview (WhatsApp, X, Telegram) of a shared quiz or deck names it and says how many questions it has. */

async function sharedInfo(id: string): Promise<{ kind: string; title: string; n: number } | null> {
  "use cache";
  cacheLife("hours");
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return null;
  try {
    const d = (await adminDb().doc(`shared/${id}`).get()).data();
    if (!d) return null;
    return { kind: String(d.kind), title: String(d.title ?? ""), n: (d.kind === "cards" ? d.cards : d.questions)?.length ?? 0 };
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: LayoutProps<"/s/[id]">): Promise<Metadata> {
  const info = await sharedInfo((await params).id);
  if (!info) return { title: BRAND.name, robots: { index: false } };
  const what = info.kind === "cards" ? `${info.n} بطاقة مراجعة` : `اختبار من ${info.n} سؤال`;
  const title = `${info.title}: ${what}`;
  const description = info.kind === "cards" ? `راجع «${info.title}» ببطاقات تقلبها، بدون حساب. من ${BRAND.name}.` : `صديقك يتحداك في «${info.title}». حل الأسئلة وشوف نتيجتك على طول، بدون حساب.`;
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, siteName: BRAND.name, type: "website", locale: "ar_SA" },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function Connection() {
  await connection();
  return null;
}

export default function SharedLayout({ children }: LayoutProps<"/s/[id]">) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <Connection />
      </Suspense>
    </>
  );
}
