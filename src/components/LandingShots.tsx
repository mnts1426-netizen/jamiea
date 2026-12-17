"use client";

import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { useI18n, useTheme } from "@/components/Providers";
import { useM } from "@/lib/dictionary-mobile";

/* Pictures of the app for the landing page, drawn from the real design tokens:
   they follow light and dark mode and never go out of date like screenshots would. */

const MENU_ICONS: IconName[] = ["home", "book", "file", "note", "check", "cards", "sparkle", "clock", "palette"];
const ACCENTS = ["blue", "violet", "mint", "orange", "coral", "pink", "teal", "yellow"] as const;
type Accent = (typeof ACCENTS)[number];

/** The app on a laptop: side menu, a file with its summary, and a quiz card. A phone sits in front showing مظهري. */
export function AppWindow() {
  const L = useM().land;
  return (
    <div className="relative mx-auto w-full max-w-xl pb-10 sm:pb-14" aria-hidden>
      <div className="shot-window card overflow-hidden shadow-lg">
        <div className="flex items-center gap-1.5 border-b border-border bg-surface-2 px-3 py-2">
          <span className="size-2.5 rounded-full bg-error" />
          <span className="size-2.5 rounded-full bg-warning" />
          <span className="size-2.5 rounded-full bg-success" />
          <span className="ms-3 h-4 flex-1 rounded-full bg-surface" />
        </div>
        <div className="flex min-h-[300px]">
          {/* side menu */}
          <div className="flex w-12 shrink-0 flex-col gap-1 border-e border-border p-2 sm:w-40">
            <div className="mb-2 flex items-center gap-2 px-1">
              <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-xs font-bold text-on-primary">م</span>
              <span className="hidden min-w-0 flex-col sm:flex">
                <span className="truncate text-[11px] font-semibold">{L.university}</span>
                <span className="truncate text-[9px] t-muted">{L.college}</span>
              </span>
            </div>
            {L.menu.map((label, i) => (
              <span
                key={label}
                className={`flex items-center gap-2 rounded-md px-1.5 py-1 text-[11px] ${i === 2 ? "bg-primary-soft font-semibold text-primary" : "t-muted"}`}
              >
                <Icon name={MENU_ICONS[i] ?? "file"} size={14} className="shrink-0" />
                <span className="hidden truncate sm:inline">{label}</span>
              </span>
            ))}
          </div>
          {/* page */}
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
            <div className="flex items-center gap-2 rounded-md border border-border p-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-error-bg text-[9px] font-bold text-error">PDF</span>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold">{L.file}</span>
              <span className="badge badge-primary !text-[10px]"><Icon name="sparkle" size={11} />{L.summary}</span>
            </div>
            <div className="flex flex-col gap-1.5 rounded-md bg-surface-2 p-3">
              {L.summaryLines.map((line) => (
                <span key={line} className="flex items-start gap-1.5 text-[11px] leading-5">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                  {line}
                </span>
              ))}
            </div>
            <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <span className="text-[10px] t-muted">{L.quiz}</span>
              <div className="grid grid-cols-2 gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-6 rounded-sm border ${i === 1 ? "border-success bg-success-bg" : "border-border"}`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-2 -end-6 hidden w-40 sm:block">
        <Phone>
          <LookScreen accent="violet" compact />
        </Phone>
      </div>
    </div>
  );
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="shot-phone rounded-[28px] border-[6px] border-text bg-bg p-1.5 shadow-lg">
      <div className="mx-auto mb-1.5 h-1.5 w-10 rounded-full bg-text/80" />
      <div className="overflow-hidden rounded-[18px]">{children}</div>
    </div>
  );
}

/** The مظهري page in small: logo, university, colour dots, text size and corners, in the chosen colour. */
function LookScreen({ accent, compact = false }: { accent: Accent; compact?: boolean }) {
  const L = useM().land;
  const { theme } = useTheme();
  return (
    <div data-accent={accent} data-theme={theme} className="flex flex-col gap-2 bg-bg p-2 text-text">
      <div className="flex items-center gap-2 rounded-md bg-surface p-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-[10px] font-bold text-on-primary">
          <Icon name="award" size={14} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[10px] font-semibold">{L.university}</span>
          <span className="truncate text-[8px] t-muted">{L.college}</span>
        </span>
      </div>
      <div className="flex flex-col gap-1.5 rounded-md bg-surface p-2">
        <span className="text-[9px] t-muted">{L.colors}</span>
        <div className="flex flex-wrap gap-1">
          {ACCENTS.map((a) => (
            <span key={a} data-accent={a} data-theme={theme} className={`size-3.5 rounded-full bg-primary ${a === accent ? "ring-2 ring-text ring-offset-1 ring-offset-surface" : ""}`} />
          ))}
        </div>
      </div>
      {!compact && (
        <div className="flex flex-col gap-1.5 rounded-md bg-surface p-2">
          <span className="text-[9px] t-muted">{L.font}</span>
          <div className="relative h-1.5 rounded-full bg-border">
            <span className="absolute inset-y-0 start-0 w-3/5 rounded-full bg-primary" />
          </div>
          <span className="text-[9px] t-muted">{L.corners}</span>
          <div className="flex gap-1.5">
            <span className="h-4 flex-1 rounded-none border border-border" />
            <span className="h-4 flex-1 rounded-sm border-2 border-primary" />
            <span className="h-4 flex-1 rounded-full border border-border" />
          </div>
        </div>
      )}
      <span className="rounded-md bg-primary py-1.5 text-center text-[10px] font-semibold text-on-primary">✓</span>
      <div className="flex flex-col gap-1 rounded-md bg-primary-soft p-2">
        <span className="h-1.5 w-3/4 rounded-full bg-primary/60" />
        <span className="h-1.5 w-1/2 rounded-full bg-primary/40" />
      </div>
    </div>
  );
}

/** "مظهري" section: tap a colour and the phone changes with it. */
export function LookShowcase() {
  const L = useM().land;
  const { locale } = useI18n();
  const [accent, setAccent] = useState<Accent>("blue");
  const { theme } = useTheme();
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="card grid grid-cols-1 items-center gap-8 overflow-hidden p-6 md:grid-cols-2 md:p-10">
        <div className="flex flex-col items-start gap-4">
          <span className="grid size-11 place-items-center rounded-md bg-primary-soft text-primary"><Icon name="palette" size={22} /></span>
          <h2 className="t-h1 text-balance">{L.lookTitle}</h2>
          <p className="t-lg t-muted">{L.lookSub}</p>
          <div className="flex flex-col gap-2">
            <span className="t-sm t-muted">{L.lookTry}</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={L.colors}>
              {ACCENTS.map((a) => (
                <button
                  key={a}
                  role="radio"
                  aria-checked={accent === a}
                  aria-label={a}
                  onClick={() => setAccent(a)}
                  data-accent={a}
                  data-theme={theme}
                  className={`size-9 rounded-full bg-primary transition-transform hover:scale-110 ${accent === a ? "ring-2 ring-text ring-offset-2 ring-offset-surface" : ""}`}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="mx-auto w-56" dir={locale === "ar" ? "rtl" : "ltr"}>
          <Phone>
            <LookScreen accent={accent} />
          </Phone>
        </div>
      </div>
    </section>
  );
}

/** "On your phone" section: the phone app with its bottom bar. */
export function PhoneShowcase() {
  const L = useM().land;
  const tabs: IconName[] = ["home", "book", "cards", "check", "grid"];
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
        <div className="order-2 mx-auto w-56 md:order-1" aria-hidden>
          <Phone>
            <div className="flex flex-col gap-2 bg-bg p-2">
              <div className="flex items-center gap-1.5">
                <span className="grid size-6 place-items-center rounded-md bg-primary text-[9px] font-bold text-on-primary">م</span>
                <span className="h-2 w-16 rounded-full bg-border" />
              </div>
              <div className="flex items-center gap-2 rounded-md bg-surface p-2">
                <div className="relative grid size-12 shrink-0 place-items-center">
                  <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="var(--border)" strokeWidth="8" />
                    <circle cx="40" cy="40" r="32" fill="none" stroke="var(--primary)" strokeWidth="8" strokeLinecap="round" strokeDasharray="201" strokeDashoffset="60" />
                  </svg>
                  <span className="text-[9px] font-bold tabular-nums">25:00</span>
                </div>
                <div className="flex flex-1 flex-col gap-1">
                  <span className="h-1.5 w-full rounded-full bg-border" />
                  <span className="h-1.5 w-2/3 rounded-full bg-border" />
                </div>
              </div>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-2 rounded-md bg-surface p-2">
                  <span className="size-5 shrink-0 rounded-sm bg-primary-soft" />
                  <span className="h-1.5 flex-1 rounded-full bg-border" />
                </div>
              ))}
              <div className="mt-1 flex justify-around rounded-md border border-border bg-surface py-1.5">
                {tabs.map((n, i) => <Icon key={n} name={n} size={14} className={i === 0 ? "text-primary" : "t-muted"} />)}
              </div>
            </div>
          </Phone>
        </div>
        <div className="order-1 flex flex-col items-start gap-4 md:order-2">
          <span className="grid size-11 place-items-center rounded-md bg-primary-soft text-primary"><Icon name="phone" size={22} /></span>
          <h2 className="t-h1 text-balance">{L.phoneTitle}</h2>
          <p className="t-lg t-muted">{L.phoneSub}</p>
        </div>
      </div>
    </section>
  );
}
