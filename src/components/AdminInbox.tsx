"use client";

import { useCallback, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { callApi } from "@/lib/data";

type Fb = { id: string; kind: string; message: string; page: string; name: string; username: string; status: string; createdAt: number };
type Er = { id: string; message: string; page: string; stack: string; count: number; day: string; lastAt: number };
type An = { id: string; title: string; body: string; level: string; createdAt: number };
type Inbox = { feedback: Fb[]; errors: Er[]; announcements: An[] };
type Tab = "feedback" | "errors" | "announcements";
type Level = "info" | "success" | "warning";

/** The owner's inbox on the admin page: reports and ideas, browser errors, and announcements to students. */
export function AdminInbox() {
  const { t, fmt, locale } = useI18n();
  const I = t.inbox;
  const [data, setData] = useState<Inbox | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>("feedback");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [level, setLevel] = useState<Level>("info");
  const [busy, setBusy] = useState(false);
  const when = (ms: number) => (ms ? new Date(ms).toLocaleString(locale === "ar" ? "ar-SA-u-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short" }) : "");

  const load = useCallback(async () => {
    try {
      const token = await auth().currentUser?.getIdToken();
      const res = await fetch("/api/admin/inbox", { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      setData((await res.json()) as Inbox);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => {
    const id = setTimeout(() => void load(), 0);
    return () => clearTimeout(id);
  }, [load]);

  const act = async (col: "feedback" | "errors", id: string, action: "resolve" | "delete") => {
    await callApi("/api/admin/inbox", { col, id, action }).catch(() => {});
    void load();
  };
  const publish = async () => {
    setBusy(true);
    await callApi("/api/admin/announcements", { action: "create", title, body, level }).catch(() => setError(true));
    setTitle("");
    setBody("");
    setBusy(false);
    void load();
  };
  const removeAnn = async (id: string) => {
    await callApi("/api/admin/announcements", { action: "delete", id }).catch(() => {});
    void load();
  };

  const open = data?.feedback.filter((f) => f.status !== "done").length ?? 0;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="t-h2">{I.title}</h2>
        <div className="tabs" role="tablist">
          {(["feedback", "errors", "announcements"] as Tab[]).map((k) => (
            <button key={k} className="tab" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
              {I[k]}{k === "feedback" && open > 0 && <span className="badge badge-primary ms-1">{open}</span>}
            </button>
          ))}
        </div>
      </div>
      {error && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{I.loadError}</div>}
      {!data ? (
        <div className="card flex flex-col gap-3 p-5"><div className="skeleton h-5 w-2/3" /><div className="skeleton h-5 w-1/2" /></div>
      ) : tab === "feedback" ? (
        data.feedback.length === 0 ? <div className="card"><div className="state"><p className="t-md t-muted">{I.noFeedback}</p></div></div> : (
          <div className="card divide-y divide-border">
            {data.feedback.map((f) => (
              <div key={f.id} className={`flex flex-col gap-2 p-4 ${f.status === "done" ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`badge ${f.kind === "bug" ? "badge-error" : f.kind === "idea" ? "badge-success" : "badge-neutral"}`}>{t.fb.kinds[f.kind as "bug"] ?? f.kind}</span>
                  <span className="t-sm font-medium">{f.name}</span>
                  <span className="t-xs t-muted" dir="ltr">{f.username}</span>
                  <span className="t-xs t-muted ms-auto">{when(f.createdAt)} · <span dir="ltr">{f.page}</span></span>
                </div>
                <p className="t-md whitespace-pre-line">{f.message}</p>
                <div className="flex gap-2">
                  {f.status !== "done" && <button className="btn btn-soft btn-sm" onClick={() => act("feedback", f.id, "resolve")}><Icon name="done" size={16} />{I.resolve}</button>}
                  <button className="btn btn-ghost btn-sm" onClick={() => act("feedback", f.id, "delete")}>{I.remove}</button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === "errors" ? (
        data.errors.length === 0 ? <div className="card"><div className="state"><p className="t-md t-muted">{I.noErrors}</p></div></div> : (
          <div className="card divide-y divide-border">
            {data.errors.map((e) => (
              <details key={e.id} className="p-4">
                <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                  <span className="badge badge-error">{fmt(I.times, { n: e.count })}</span>
                  <span className="t-sm min-w-0 flex-1 truncate font-medium" dir="ltr">{e.message}</span>
                  <span className="t-xs t-muted" dir="ltr">{e.page} · {when(e.lastAt)}</span>
                </summary>
                <pre className="t-xs mt-3 max-h-60 overflow-auto rounded-md bg-surface-2 p-3" dir="ltr">{e.stack}</pre>
                <button className="btn btn-ghost btn-sm mt-2" onClick={() => act("errors", e.id, "delete")}>{I.remove}</button>
              </details>
            ))}
          </div>
        )
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card flex flex-col gap-3 p-5">
            <h3 className="t-md font-semibold">{I.newAnn}</h3>
            <label className="field"><span>{I.annTitle}</span><input className="input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></label>
            <label className="field"><span>{I.annBody}</span><textarea className="input" value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} /></label>
            <div className="tabs self-start" role="radiogroup" aria-label={I.annLevel}>
              {(Object.keys(I.levels) as Level[]).map((l) => <button key={l} className="tab" role="radio" aria-checked={level === l} onClick={() => setLevel(l)}>{I.levels[l]}</button>)}
            </div>
            <button className="btn btn-primary self-end" onClick={publish} disabled={title.trim().length < 2 || busy}>{busy && <span className="spinner" aria-hidden />}<Icon name="bell" size={18} />{I.publish}</button>
          </div>
          <div className="card divide-y divide-border">
            {data.announcements.length === 0 ? <div className="state"><p className="t-md t-muted">{I.noAnn}</p></div> : data.announcements.map((a) => (
              <div key={a.id} className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="t-md font-semibold">{a.title}</p>
                  {a.body && <p className="t-sm t-muted">{a.body}</p>}
                  <p className="t-xs t-muted mt-1">{I.levels[a.level as Level] ?? a.level} · {when(a.createdAt)}</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => removeAnn(a.id)}>{I.remove}</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
