"use client";

import Link from "next/link";
import { useI18n } from "@/components/Providers";
import { Icon, type IconName } from "@/components/Icon";
import { useCol, type Session, type Task } from "@/lib/data";
import { progress, type BadgeKey } from "@/lib/points";

const BADGE_ICONS: Record<BadgeKey, IconName> = {
  first: "star",
  streak3: "flame",
  streak7: "flame",
  hours10: "clock",
  perfect: "sparkle",
  sessions30: "check",
  tasks20: "done",
  early: "sun",
};

export default function ProgressPage() {
  const { t, fmt, locale } = useI18n();
  const sessions = useCol<Session>("sessions");
  const tasks = useCol<Task>("tasks").items;
  const p = progress(sessions.items, tasks);
  const maxDay = Math.max(30, ...p.week.map((d) => d.minutes));
  const weekday = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en", { weekday: "short" });

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="t-h1">{t.fx.progressTitle}</h1>
        <p className="t-md t-muted mt-1">{t.fx.progressSub}</p>
      </div>

      {!sessions.ready ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card flex flex-col gap-3 p-5"><div className="skeleton h-4 w-24" /><div className="skeleton h-9 w-20" /></div>
          ))}
        </div>
      ) : sessions.items.length === 0 ? (
        <div className="card">
          <div className="state">
            <div className="state-icon bg-primary-soft text-primary"><Icon name="flame" size={28} /></div>
            <p className="t-md t-muted max-w-sm">{t.fx.emptyProgress}</p>
            <Link href="/focus" className="btn btn-primary"><Icon name="clock" size={18} />{t.fx.startFocus}</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="card flex flex-col gap-2 p-5">
              <span className="t-sm t-muted flex items-center gap-2"><Icon name="star" size={18} className="text-primary" />{t.fx.points}</span>
              <span className="t-h1 tabular-nums">{p.points}</span>
              <div className="flex items-center justify-between t-xs t-muted">
                <span className="badge badge-primary">{fmt(t.fx.level, { n: p.level })}</span>
                <span>{fmt(t.fx.toNext, { n: p.toNext })}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-primary" style={{ width: `${p.levelProgress * 100}%` }} />
              </div>
            </div>
            <div className="card flex flex-col gap-2 p-5">
              <span className="t-sm t-muted flex items-center gap-2"><Icon name="flame" size={18} className="text-warning" />{t.fx.streak}</span>
              <span className="t-h1 tabular-nums">{p.streak}</span>
              <span className="t-xs t-muted">{fmt(t.fx.best, { n: p.best })}</span>
            </div>
            <div className="card flex flex-col gap-2 p-5">
              <span className="t-sm t-muted flex items-center gap-2"><Icon name="clock" size={18} className="text-success" />{t.fx.studyTime}</span>
              <span className="t-h1 tabular-nums">{fmt(t.fx.hours, { h: Math.floor(p.minutes / 60), m: p.minutes % 60 })}</span>
              <span className="t-xs t-muted">{fmt(t.fx.sessionsCount, { n: sessions.items.length })}</span>
            </div>
          </div>

          <div className="card flex flex-col gap-4 p-5">
            <h2 className="t-h3">{t.fx.thisWeek}</h2>
            <div className="flex h-44 items-end gap-3" role="img" aria-label={p.week.map((d) => `${weekday.format(d.day)} ${d.minutes}`).join("، ")}>
              {p.week.map((d, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <span className="t-xs t-muted tabular-nums">{d.minutes || ""}</span>
                  <div
                    className={`w-full max-w-10 rounded-t-[var(--radius-sm)] ${i === 6 ? "bg-primary" : "bg-primary-soft"}`}
                    style={{ height: `${Math.max(4, (d.minutes / maxDay) * 120)}px` }}
                  />
                  <span className="t-xs t-muted">{weekday.format(d.day)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="card flex flex-col gap-4 p-5">
          <h2 className="t-h3">{t.fx.badges}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(Object.keys(BADGE_ICONS) as BadgeKey[]).map((k) => {
              const on = p.earned[k];
              const [name, desc] = t.fx.badge[k];
              return (
                <div key={k} className={`flex flex-col items-center gap-2 rounded-[var(--radius-md)] border border-border p-4 text-center ${on ? "" : "border-dashed"}`} title={desc}>
                  <div className={`state-icon !size-12 ${on ? "bg-warning-bg text-warning" : "bg-surface-2 t-muted"}`}>
                    <Icon name={on ? BADGE_ICONS[k] : "lock"} size={22} />
                  </div>
                  <span className="t-sm font-semibold">{name}</span>
                  <span className="t-xs t-muted">{desc}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card flex flex-col gap-3 p-5">
          <h2 className="t-h3">{t.fx.howPoints}</h2>
          <ul className="flex flex-col gap-2 t-sm">
            {t.fx.howPointsList.map((x) => (
              <li key={x} className="flex items-center gap-2"><Icon name="done" size={16} className="text-success" />{x}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
