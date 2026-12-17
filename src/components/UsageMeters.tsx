"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { useI18n } from "@/components/Providers";
import { useP, useUntil } from "@/lib/dictionary-plans";
import { useUsage } from "@/lib/quota";

/** One limit as a bar: how much is left, and when it refreshes. */
export function Meter({ label, used, limit, resetAt, unit }: { label: string; used: number; limit: number; resetAt: number | null; unit?: string }) {
  const P = useP();
  const until = useUntil();
  const { fmt } = useI18n();
  const left = Math.max(0, Math.round((limit - used) * 10) / 10);
  const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
  const tone = pct >= 90 ? "bg-error" : pct >= 70 ? "bg-warning" : "bg-primary";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="t-sm font-semibold">{label}</span>
        <span className="t-xs t-muted tabular-nums">{fmt(P.usage.left, { n: `${left}${unit ?? ""}`, t: `${limit}${unit ?? ""}` })}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.round(used)}>
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="t-xs t-muted">{resetAt ? P.usage.resetsIn.replace("{time}", until(resetAt)) : P.usage.fresh}</span>
    </div>
  );
}

/** The dashboard card: the 5-hour and weekly limits at a glance, with a link to the full usage page. */
export function UsageCard() {
  const P = useP();
  const u = useUsage();
  return (
    <div className="card flex flex-col gap-4 p-6">
      <div className="flex items-center gap-2">
        <Icon name="sparkle" size={18} className="text-primary" />
        <h2 className="t-md flex-1 font-semibold">{P.usage.title}</h2>
        <span className="badge badge-primary">{P.names[u.plan]}</span>
      </div>
      {u.ready ? (
        <>
          <Meter label={P.usage.window} used={u.winUsed} limit={u.limits.window} resetAt={u.winResetAt} />
          <Meter label={P.usage.week} used={u.weekUsed} limit={u.limits.week + u.borrowed} resetAt={u.weekResetAt} />
        </>
      ) : (
        <><div className="skeleton h-10" /><div className="skeleton h-10" /></>
      )}
      <Link href="/usage" className="link t-sm self-start">{P.limit.details}</Link>
    </div>
  );
}
