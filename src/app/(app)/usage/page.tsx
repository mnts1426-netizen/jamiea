"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { Meter } from "@/components/UsageMeters";
import { useI18n } from "@/components/Providers";
import { callApi, useCol, type FileItem } from "@/lib/data";
import { useP } from "@/lib/dictionary-plans";
import { USAGE_KINDS } from "@/lib/limits";
import { useUsage } from "@/lib/quota";

/* "استهلاكي": every limit with when it refreshes, and where this week's usage went. */
export default function UsagePage() {
  const P = useP();
  const { fmt, locale } = useI18n();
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
            <Meter label={P.usage.week} used={u.weekUsed} limit={u.limits.week + u.borrowed} resetAt={u.weekResetAt} />
            {u.borrowed > 0 && <p className="t-xs t-muted -mt-3">{fmt(P.usage.borrowed, { n: u.borrowed })}</p>}
            {u.saved > 0 && (
              <p className="t-sm -mt-2 flex items-center gap-2">
                <Icon name="wallet" size={16} />
                {fmt(P.usage.saved, { n: u.saved, date: new Date(u.savedNextEnd ?? 0).toLocaleDateString(locale === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { day: "numeric", month: "long" }) })}
              </p>
            )}
            <Meter label={P.usage.audio} used={u.audioUsed} limit={u.limits.audioMinutes} resetAt={u.weekResetAt} />
            {files.ready && <Meter label={P.usage.storage} used={usedMB} limit={u.limits.storageMB} resetAt={null} unit=" MB" />}
            {u.isNew && <p className="alert alert-info">{P.usage.newNote}</p>}
          </>
        ) : (
          [0, 1, 2].map((i) => <div key={i} className="skeleton h-12" />)
        )}
      </section>

      {u.ready && <Borrow room={u.limits.week - u.borrowed} />}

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

/** Moves units from next week's allowance into this week. */
function Borrow({ room }: { room: number }) {
  const B = useP().borrow;
  const { fmt, locale } = useI18n();
  const [n, setN] = useState(Math.min(50, room));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const take = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await callApi("/api/usage/borrow", { units: n });
      setMsg({ ok: true, text: fmt(B.done, { n }) });
    } catch {
      setMsg({ ok: false, text: B.error });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section id="borrow" className="card flex scroll-mt-20 flex-col gap-3 p-6">
      <h2 className="t-h3">{B.title}</h2>
      <p className="t-sm t-muted">{B.body}</p>
      {room <= 0 ? (
        <p className="t-sm">{B.none}</p>
      ) : (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void take();
          }}
        >
          <label className="field">
            <span className="field-label">{B.amount}</span>
            <input className="input !w-32" type="number" dir="ltr" min={1} max={room} value={n} onChange={(e) => setN(Math.max(1, Math.min(room, Math.trunc(Number(e.target.value) || 1))))} />
          </label>
          <button type="button" className="btn btn-ghost" onClick={() => setN(room)}>{fmt(B.all, { n: room })}</button>
          <button className="btn btn-primary" disabled={busy || n < 1}>{B.take}</button>
        </form>
      )}
      {msg && <p className={`t-sm ${msg.ok ? "text-ok" : "text-bad"}`} role="status">{msg.text}</p>}
    </section>
  );
}
