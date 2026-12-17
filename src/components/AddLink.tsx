"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/components/Providers";
import { callApi, type FileItem } from "@/lib/data";
import { usePlay } from "@/lib/dictionary-play";
import { COST } from "@/lib/limits";

const isYoutube = (u: string) => /(^|\/\/|\.)(youtube\.com|youtu\.be)\//i.test(u);

/** A button that adds a web page or a YouTube video to the subject as a source file, or text the
    student pastes by hand when a page cannot be read (it needs a sign-in, or draws its text with scripts). */
export function AddLink({ subjectId, onDone }: { subjectId: string; onDone?: (name: string) => void }) {
  const L = usePlay().links;
  const { fmt, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"link" | "paste">("link");
  const [url, setUrl] = useState("");
  const [start, setStart] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [canPaste, setCanPaste] = useState(false);

  const reset = () => {
    setOpen(false);
    setUrl("");
    setStart(0);
    setTitle("");
    setText("");
    setMode("link");
    setCanPaste(false);
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    setCanPaste(false);
    try {
      const body =
        mode === "paste"
          ? { subjectId, url: url.trim(), text: text.trim(), title: title.trim(), locale }
          : { subjectId, url: url.trim(), start: isYoutube(url) ? start : 0, locale };
      const r = await callApi<{ id: string; name: string }>("/api/sources", body);
      reset();
      onDone?.(fmt(L.done, { name: r.name }));
    } catch (e) {
      const m = (e as Error).message;
      // Limits are explained by the notice over the page.
      if (!/limit|busy/.test(m)) {
        if (mode === "paste") setError(m.includes("no readable") ? L.tooShort : L.unreachable);
        else {
          setError(m.includes("bad url") ? L.badUrl : m.includes("no readable") ? L.noText : m.includes("not a web page") ? L.notPage : m.includes("video") ? L.video : L.unreachable);
          // A page that could not be read can still be added by pasting its text.
          if (!isYoutube(url) && !m.includes("not a web page")) setCanPaste(true);
        }
      }
    }
    setBusy(false);
  };

  return (
    <>
      <button className="btn btn-ghost" onClick={() => setOpen(true)}>
        <Icon name="globe" size={18} /> {L.add}
      </button>
      {open && (
        <Modal title={L.title} onClose={() => !busy && reset()}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy && (mode === "paste" ? text.trim() : url.trim())) void submit();
            }}
          >
            <div className="flex gap-2" role="group" aria-label={L.title}>
              {(["link", "paste"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={mode === k}
                  className={`btn btn-sm ${mode === k ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => {
                    setMode(k);
                    setError("");
                  }}
                >
                  {k === "link" ? L.modeLink : L.modePaste}
                </button>
              ))}
            </div>
            {mode === "link" ? (
              <>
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
                <p className="t-xs t-muted">
                  {fmt(L.costVideo, { n: COST.video })} {L.savedHint}
                </p>
              </>
            ) : (
              <>
                <p className="t-sm t-muted">{L.pasteSub}</p>
                <label className="field">
                  <span className="field-label">{L.pasteTitle}</span>
                  <input className="input" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-label">{L.pasteText}</span>
                  <textarea className="input min-h-48 py-3 leading-7" dir="auto" value={text} maxLength={200_000} onChange={(e) => setText(e.target.value)} required />
                </label>
              </>
            )}
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {canPaste && (
              <button type="button" className="btn btn-soft" onClick={() => { setMode("paste"); setError(""); setCanPaste(false); }}>
                <Icon name="note" size={16} /> {L.pasteInstead}
              </button>
            )}
            {busy && <p className="t-sm t-muted flex items-center gap-2" role="status"><span className="spinner" /> {L.working}</p>}
            <button className="btn btn-primary" disabled={busy || !(mode === "paste" ? text.trim() : url.trim())}>{L.save}</button>
          </form>
        </Modal>
      )}
    </>
  );
}

/** On a video's file: reads the next 30 minutes of the same video into a new file. */
export function NextPart({ file, subjectId, onDone }: { file: FileItem; subjectId: string; onDone?: (msg: string) => void }) {
  const L = usePlay().links;
  const { fmt, locale } = useI18n();
  const [busy, setBusy] = useState(false);
  const next = (file.start ?? 0) + 30;
  if (next > 600) return null;
  return (
    <button
      className="link t-xs self-start"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await callApi("/api/sources", { subjectId, url: file.url, start: next, locale });
          onDone?.(L.nextDone);
        } catch (e) {
          if (!/limit|busy/.test((e as Error).message)) onDone?.(L.video);
        }
        setBusy(false);
      }}
    >
      {busy ? L.nextWorking : fmt(L.next, { m: next })}
    </button>
  );
}
