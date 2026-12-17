"use client";

import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";

/* Small building blocks shared by the feature pages, so every page has the same header, tabs and empty states. */

export function PageHeader({ title, sub, icon, children }: { title: string; sub?: string; icon?: IconName; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-4">
      {icon && (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-acc-soft text-acc">
          <Icon name={icon} size={24} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="t-h1">{title}</h1>
        {sub && <p className="t-sm text-mute">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Tabs<K extends string>({ tabs, value, onChange }: { tabs: { key: K; label: string; count?: number; icon?: IconName }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div role="tablist" className="flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-card p-1.5">
      {tabs.map((x) => (
        <button
          key={x.key}
          role="tab"
          aria-selected={value === x.key}
          onClick={() => onChange(x.key)}
          className={`flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm ${value === x.key ? "bg-acc-soft font-bold text-acc" : "text-ink hover:bg-bg"}`}
        >
          {x.icon && <Icon name={x.icon} size={16} />}
          {x.label}
          {x.count !== undefined && <span className="text-xs opacity-60">{x.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon, title, sub, children }: { icon: IconName; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-bg text-mute">
        <Icon name={icon} size={26} />
      </span>
      <strong className="t-lg">{title}</strong>
      {sub && <p className="max-w-md t-sm text-mute">{sub}</p>}
      {children}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "acc" }: { label: string; value: ReactNode; hint?: string; tone?: "acc" | "ok" | "warm" | "bad" }) {
  const color = { acc: "text-acc", ok: "text-ok", warm: "text-warm", bad: "text-bad" }[tone];
  return (
    <div className="card flex flex-col gap-1 p-5">
      <span className="t-sm text-mute">{label}</span>
      <strong className={`t-h2 ${color}`}>{value}</strong>
      {hint && <span className="t-xs text-mute">{hint}</span>}
    </div>
  );
}

export function Section({ title, icon, children, action }: { title: string; icon?: IconName; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {icon && <Icon name={icon} size={18} className="text-acc" />}
        <h2 className="t-h3 flex-1">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A horizontal bar for progress and simple charts. `label` is what screen readers announce for it. */
export function Bar({ value, max, tone = "acc", label }: { value: number; max: number; tone?: "acc" | "ok" | "warm" | "bad"; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const bg = { acc: "bg-acc", ok: "bg-ok", warm: "bg-warm", bad: "bg-bad" }[tone];
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg" role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${bg} transition-[width]`} style={{ width: `${pct}%` }} />
    </div>
  );
}
