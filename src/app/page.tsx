"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, useI18n } from "@/components/Providers";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Icon, type IconName } from "@/components/Icon";

/* The intro page for visitors. A signed-in student goes straight to their dashboard. */
export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { t, locale, setLocale } = useI18n();
  const L = t.land;

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [user, loading, router]);

  return (
    <div className="land min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary font-bold text-on-primary">م</span>
            <strong className="t-md truncate">{t.appName}</strong>
          </Link>
          <div className="ms-auto flex shrink-0 items-center gap-1">
            <button className="btn btn-ghost btn-icon" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} aria-label={t.language} title={t.language}>
              <Icon name="globe" size={18} />
            </button>
            <ThemeToggle />
            <Link href="/login?mode=signin" className="btn btn-ghost hidden sm:inline-flex">{L.signIn}</Link>
            <Link href="/login" className="btn btn-primary">{L.start}</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="land-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:py-20 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-5">
            <span className="badge badge-primary"><Icon name="sparkle" size={14} />{L.heroTag}</span>
            <h1 className="t-display text-balance">{L.heroTitle}</h1>
            <p className="t-lg t-muted max-w-xl">{L.heroSub}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/login" className="btn btn-primary btn-lg">{L.start}<Icon name={locale === "ar" ? "chevronLeft" : "chevronRight"} size={18} /></Link>
              <Link href="/login?mode=signin" className="btn btn-soft btn-lg">{L.signIn}</Link>
            </div>
            <p className="t-sm t-muted flex items-center gap-2"><Icon name="lock" size={16} />{L.heroNote}</p>
          </div>
          <Mockup />
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="t-h1 mb-8 text-center text-balance">{L.featuresTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {L.features.map((f) => (
            <div key={f.title} className="card flex flex-col gap-3 p-5">
              <span className="grid size-11 place-items-center rounded-md bg-primary-soft text-primary"><Icon name={f.icon as IconName} size={22} /></span>
              <h3 className="t-md font-semibold">{f.title}</h3>
              <p className="t-sm t-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="t-h1 mb-8 text-center">{L.stepsTitle}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {L.steps.map((s, i) => (
            <li key={s.title} className="card flex items-start gap-4 p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary t-md font-bold text-on-primary">{i + 1}</span>
              <div>
                <h3 className="t-md font-semibold">{s.title}</h3>
                <p className="t-sm t-muted mt-1">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Trust */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="card grid gap-6 p-6 md:grid-cols-[1fr_2fr] md:p-8">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-md bg-success-bg text-success"><Icon name="shield" size={22} /></span>
            <h2 className="t-h2">{L.trustTitle}</h2>
          </div>
          <ul className="flex flex-col gap-3">
            {L.trust.map((x) => <li key={x} className="t-md flex items-start gap-2"><Icon name="done" size={18} className="mt-1 shrink-0 text-success" />{x}</li>)}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-14">
        <h2 className="t-h1 mb-6 text-center">{L.faqTitle}</h2>
        <div className="card divide-y divide-border">
          {L.faq.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="t-md flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                {f.q}
                <Icon name="chevronDown" size={18} className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="t-md t-muted mt-3">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="land-cta flex flex-col items-center gap-4 rounded-lg p-8 text-center md:p-12">
          <h2 className="t-h1">{L.ctaTitle}</h2>
          <p className="t-lg max-w-xl opacity-90">{L.ctaSub}</p>
          <Link href="/login" className="btn btn-lg land-cta-btn">{L.start}</Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6">
          <span className="t-sm t-muted">© 2026 {t.appName}</span>
          <nav className="flex gap-4">
            <Link href="/privacy" className="link t-sm">{L.privacy}</Link>
            <Link href="/terms" className="link t-sm">{L.terms}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** A small picture of the app built from real components, so it follows the theme and the student's look. */
function Mockup() {
  const { t } = useI18n();
  const L = t.land;
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden>
      <div className="card flex flex-col gap-4 p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <strong className="t-lg">{L.mockGreeting} 👋</strong>
          <span className="badge badge-warning"><Icon name="flame" size={14} />{L.mockStreak}</span>
        </div>
        <div className="flex items-center gap-4 rounded-md bg-surface-2 p-4">
          <div className="relative grid size-20 shrink-0 place-items-center">
            <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--border)" strokeWidth="7" />
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" strokeDasharray="213.6" strokeDashoffset="70" />
            </svg>
            <span className="t-md font-bold tabular-nums">17:42</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="t-sm t-muted">{L.mockFocus}</span>
            <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i < 2 ? "bg-primary" : "bg-border"}`} />)}</div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="t-sm t-muted">{L.mockQuiz}</span>
          <p className="t-md font-semibold">{L.mockQ}</p>
          <div className="flex items-center gap-2 rounded-md border border-success bg-success-bg px-3 py-2 t-sm text-success"><Icon name="success" size={16} />{L.mockA}</div>
        </div>
      </div>
      <div className="card absolute -bottom-6 -start-4 hidden items-center gap-2 px-4 py-3 shadow-md sm:flex">
        <Icon name="star" size={18} className="text-primary" />
        <span className="t-sm font-semibold tabular-nums">+25</span>
      </div>
    </div>
  );
}
