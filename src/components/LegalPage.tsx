"use client";

import Link from "next/link";
import { useI18n } from "@/components/Providers";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Icon } from "@/components/Icon";

export type LegalDoc = { title: string; updated: string; intro: string; sections: { h: string; p: string[] }[] };

/** The privacy policy and terms pages: one readable column, in the student's language. */
export function LegalPage({ doc }: { doc: Record<"ar" | "en", LegalDoc> }) {
  const { t, locale, setLocale } = useI18n();
  const d = doc[locale];
  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-md bg-primary font-bold text-on-primary">م</span>
            <strong className="t-md">{t.appName}</strong>
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <button className="btn btn-ghost btn-icon" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} aria-label={t.language} title={t.language}>
              <Icon name="globe" size={18} />
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
        <div>
          <h1 className="t-h1">{d.title}</h1>
          <p className="t-sm t-muted mt-2">{d.updated}</p>
        </div>
        <p className="t-lg">{d.intro}</p>
        {d.sections.map((s) => (
          <section key={s.h} className="flex flex-col gap-2">
            <h2 className="t-h3">{s.h}</h2>
            {s.p.map((p, i) => <p key={i} className="t-md leading-relaxed text-text-2">{p}</p>)}
          </section>
        ))}
        <div className="flex gap-4 border-t border-border pt-6">
          <Link href="/privacy" className="link t-sm">{t.land.privacy}</Link>
          <Link href="/terms" className="link t-sm">{t.land.terms}</Link>
        </div>
      </main>
    </div>
  );
}
