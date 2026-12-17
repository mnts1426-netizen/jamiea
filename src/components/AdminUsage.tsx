"use client";

import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { useI18n } from "@/components/Providers";
import { useP } from "@/lib/dictionary-plans";

type Day = { day: string; ai: number; aiCached: number; aiBusy: number };
type Usage = { days: Day[]; students: number; newToday: number; storageBytes: number; files: number };

/** Free file storage on Supabase (bytes). */
const STORAGE_LIMIT = 1024 ** 3;
const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "";

/** The admin page's usage card: how close the site is to the free plans' limits, so a limit never comes as a surprise. */
export function AdminUsage() {
  const { fmt } = useI18n();
  const U = useP().site;
  const [data, setData] = useState<Usage | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      const token = await auth().currentUser?.getIdToken();
      const res = await fetch("/api/admin/usage", { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      setData((await res.json()) as Usage);
    })().catch(() => setError(true));
  }, []);

  if (error) return <div className="card p-5 t-sm t-muted">{U.error}</div>;
  if (!data) return <div className="card p-5 skeleton h-40" aria-busy="true" />;

  const today = data.days[0]!;
  const max = Math.max(1, ...data.days.map((d) => d.ai + d.aiCached));
  const storagePct = Math.min(100, Math.round((data.storageBytes / STORAGE_LIMIT) * 100));
  const mb = (b: number) => (b / 1024 ** 2).toFixed(b < 10 * 1024 ** 2 ? 1 : 0);

  return (
    <section className="card p-5">
      <h2 className="t-h3">{U.title}</h2>
      <p className="t-sm t-muted mt-1">{U.lead}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <Stat label={U.aiToday} value={today.ai} note={fmt(U.cachedNote, { n: today.aiCached })} />
        <Stat label={U.busyToday} value={today.aiBusy} note={today.aiBusy ? U.busyWarn : U.busyOk} warn={today.aiBusy > 0} />
        <Stat label={U.students} value={data.students} note={fmt(U.newToday, { n: data.newToday })} />
        <Stat label={U.storage} value={`${storagePct}%`} note={fmt(U.storageNote, { mb: mb(data.storageBytes), n: data.files })} warn={storagePct >= 70} />
      </div>

      <div className="mt-5">
        <p className="t-sm font-semibold">{U.week}</p>
        <div className="mt-2 flex h-28 items-end gap-2" dir="ltr">
          {[...data.days].reverse().map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1" title={`${d.day}: ${d.ai} + ${d.aiCached}`}>
              <div className="flex w-full flex-col justify-end" style={{ height: "5.5rem" }}>
                <div className="w-full rounded-t bg-primary/35" style={{ height: `${(d.aiCached / max) * 100}%` }} />
                <div className="w-full bg-primary" style={{ height: `${(d.ai / max) * 100}%` }} />
              </div>
              <span className="t-xs t-muted">{d.day.slice(8)}</span>
            </div>
          ))}
        </div>
        <p className="t-xs t-muted mt-2">{U.legend}</p>
      </div>

      <p className="t-sm t-muted mt-4">
        {U.consoles}{" "}
        <a className="link" href={`https://console.firebase.google.com/project/${project}/firestore/usage`} target="_blank" rel="noreferrer">Firestore</a>
        {" · "}
        <a className="link" href="https://aistudio.google.com/usage" target="_blank" rel="noreferrer">Gemini</a>
      </p>
    </section>
  );
}

function Stat({ label, value, note, warn }: { label: string; value: string | number; note: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${warn ? "border-warning" : "border-line"}`}>
      <p className="t-xs t-muted">{label}</p>
      <p className="t-h2 mt-1 tabular-nums">{value}</p>
      <p className={`t-xs mt-1 ${warn ? "text-warning" : "t-muted"}`}>{note}</p>
    </div>
  );
}
