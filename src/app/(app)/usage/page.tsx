"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Meter } from "@/components/UsageMeters";
import { useI18n } from "@/components/Providers";
import { useCol, type FileItem } from "@/lib/data";
import { useP } from "@/lib/dictionary-plans";
import { USAGE_KINDS } from "@/lib/limits";
import { useUsage } from "@/lib/quota";

/* "استهلاكي": every limit with when it refreshes, and where this week's usage went. */
export default function UsagePage() {
  const P = useP();
  const { fmt } = useI18n();
  const u = useUsage();
  const files = useCol<FileItem>("files");
  const usedMB = Math.round((files.items.reduce((a, f) => a + (f.size || 0), 0) / 1024 ** 2) * 10) / 10;
  const kinds = USAGE_KINDS.map((k) => ({ k, n: u.byKind[k] ?? 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const total = kinds.reduce((a, x) => a + x.n, 0);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={P.usage.title} sub={P.usage.sub} icon="chart">
        <Link href="/plans" className="btn btn-soft">{P.usage.upgrade}</Link>
      </PageHeader>

      <section className="card flex flex-col gap-5 p-6" aria-busy={!u.ready}>
        <div className="flex items-center justify-between gap-3">
          <strong className="t-md">{fmt(P.usage.plan, { plan: P.names[u.plan] })}</strong>
        </div>
        {u.ready ? (
          <>
            <Meter label={P.usage.window} used={u.winUsed} limit={u.limits.window} resetAt={u.winResetAt} />
            <Meter label={P.usage.week} used={u.weekUsed} limit={u.limits.week} resetAt={u.weekResetAt} />
            <Meter label={P.usage.audio} used={u.audioUsed} limit={u.limits.audioMinutes} resetAt={u.weekResetAt} />
            {files.ready && <Meter label={P.usage.storage} used={usedMB} limit={u.limits.storageMB} resetAt={null} unit=" MB" />}
            {u.isNew && <p className="alert alert-info">{P.usage.newNote}</p>}
          </>
        ) : (
          [0, 1, 2].map((i) => <div key={i} className="skeleton h-12" />)
        )}
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="t-h3">{P.usage.where}</h2>
        {!u.ready ? (
          <div className="skeleton h-24" />
        ) : kinds.length === 0 ? (
          <p className="t-sm t-muted">{P.usage.none}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {kinds.map(({ k, n }) => (
              <li key={k} className="flex flex-col gap-1">
                <div className="flex justify-between gap-2 t-sm">
                  <span>{P.usage.kinds[k]}</span>
                  <span className="t-muted tabular-nums">{fmt(P.usage.units, { n })} · {Math.round((n / total) * 100)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(n / total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="t-xs t-muted">{P.unitsHelp}</p>
      </section>
    </div>
  );
}
