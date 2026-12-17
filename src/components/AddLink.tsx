"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/components/Providers";
import { callApi } from "@/lib/data";
import { usePlay } from "@/lib/dictionary-play";
import { COST } from "@/lib/limits";

const isYoutube = (u: string) => /(^|\/\/|\.)(youtube\.com|youtu\.be)\//i.test(u);

/** A button that adds a web page or a YouTube video to the subject as a source file. */
export function AddLink({ subjectId, onDone }: { subjectId: string; onDone?: (name: string) => void }) {
  const L = usePlay().links;
  const { fmt, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [start, setStart] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await callApi<{ id: string; name: string }>("/api/sources", { subjectId, url: url.trim(), start: isYoutube(url) ? start : 0, locale });
      setOpen(false);
      setUrl("");
      setStart(0);
      onDone?.(fmt(L.done, { name: r.name }));
    } catch (e) {
      const m = (e as Error).message;
      // Limits are explained by the notice over the page.
      if (!/limit|busy/.test(m))
        setError(m.includes("bad url") ? L.badUrl : m.includes("no readable") ? L.noText : m.includes("not a web page") ? L.notPage : m.includes("video") ? L.video : L.unreachable);
    }
    setBusy(false);
  };

  return (
    <>
      <button className="btn btn-ghost" onClick={() => setOpen(true)}>
        <Icon name="globe" size={18} /> {L.add}
      </button>
      {open && (
        <Modal title={L.title} onClose={() => !busy && setOpen(false)}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (url.trim() && !busy) void submit();
            }}
          >
            <p className="t-sm t-muted">{L.sub}</p>
            <label className="field">
              <span className="field-label">{L.url}</span>
              <input className="input" type="url" dir="ltr" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} required />
            </label>
            {isYoutube(url) && (
              <label className="field">
                <span className="field-label">{L.start}</span>
                <input className="input" type="number" min={0} max={600} step={30} value={start} onChange={(e) => setStart(Math.max(0, Math.min(600, Number(e.target.value) || 0)))} />
                <span className="field-hint">{L.startHint}</span>
              </label>
            )}
            <p className="t-xs t-muted">{fmt(L.costVideo, { n: COST.video })}</p>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {busy && <p className="t-sm t-muted flex items-center gap-2" role="status"><span className="spinner" /> {L.working}</p>}
            <button className="btn btn-primary" disabled={busy || !url.trim()}>{L.save}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
