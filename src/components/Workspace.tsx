"use client";

import { savedRate, speakable, voicesFor } from "@/lib/voice";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Chat } from "@/components/Chat";
import { AiNote } from "@/components/TrustGate";
import { addItem, callAI, type FileItem } from "@/lib/data";
import { isAudio } from "@/lib/fileTypes";
import { bump } from "@/lib/activity";
import { useMd } from "@/lib/dictionary-media";
import { useX } from "@/lib/dictionary-extra";

const MAX_SOURCES = 3;

/** A subject's sources, NotebookLM style: pick files, ask questions answered only from them with
 *  citations, and listen to an "audio overview" of them read by two voices. */
export function SourcesTab({ subjectId, subjectName, files }: { subjectId: string; subjectName?: string; files: FileItem[] }) {
  const W = useMd().ws;
  const readable = files.filter((f) => !isAudio(f.contentType));
  const [picked, setPicked] = useState<string[] | null>(null);
  // Until the student chooses, the newest few files are the sources.
  const chosen = picked ?? readable.slice(0, MAX_SOURCES).map((f) => f.id);
  const toggle = (id: string) => {
    const on = chosen.includes(id);
    setPicked(on ? chosen.filter((i) => i !== id) : [...chosen, id]);
  };

  if (!readable.length)
    return (
      <div className="card"><div className="state"><Icon name="file" size={28} /><p className="t-md t-muted">{W.empty}</p></div></div>
    );

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <aside className="card flex flex-col gap-2 p-4 lg:self-start">
        <strong className="t-sm">{W.pick}</strong>
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {readable.map((f) => {
            const on = chosen.includes(f.id);
            return (
              <li key={f.id}>
                <label className="check t-sm">
                  <input type="checkbox" checked={on} disabled={!on && chosen.length >= MAX_SOURCES} onChange={() => toggle(f.id)} />
                  <span className="min-w-0 truncate">{f.name}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {chosen.length >= MAX_SOURCES && readable.length > MAX_SOURCES && <span className="t-xs t-muted">{W.tooMany}</span>}
      </aside>
      <div className="flex min-w-0 flex-col gap-4">
        <section className="card flex flex-col gap-2 p-4">
          <h3 className="t-h3">{W.title}</h3>
          <p className="t-sm t-muted">{W.sub}</p>
          <div className="flex h-[28rem] flex-col">
            <Chat key={chosen.join()} subject={subjectName} fileIds={chosen} empty={W.sub} starters={[W.s1, W.s2, W.s3]} />
          </div>
        </section>
        <AudioOverview key={`talk-${chosen.join()}`} subjectId={subjectId} fileIds={chosen} />
      </div>
    </div>
  );
}

type Line = { speaker: "host" | "guest"; text: string };

/** A short two-voice talk about the chosen files, read aloud by the device's own voices (no cost). */
function AudioOverview({ subjectId, fileIds }: { subjectId: string; fileIds: string[] }) {
  const { t, locale } = useI18n();
  const W = useMd().ws;
  const [talk, setTalk] = useState<{ title: string; lines: Line[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(-1);
  const [noVoice, setNoVoice] = useState(false);
  const stopped = useRef(false);

  useEffect(() => () => { stopped.current = true; window.speechSynthesis?.cancel(); }, []);

  const make = async () => {
    setBusy(true);
    setError("");
    try {
      const { talk: made } = await callAI<{ talk: { title: string; lines: Line[] } }>("study", { mode: "podcast", fileIds, locale });
      setTalk(made);
      void addItem("notes", { subjectId, title: `${W.overview}: ${made.title}`, body: made.lines.map((l) => `**${l.speaker === "host" ? W.host : W.guest}:** ${l.text}`).join("\n\n"), kind: "note" });
      bump("notes");
    } catch {
      setError(t.aiError);
    } finally {
      setBusy(false);
    }
  };

  const play = (from = 0) => {
    const synth = window.speechSynthesis;
    if (!synth || !talk) return setNoVoice(true);
    synth.cancel();
    stopped.current = false;
    // Best voices first (natural/neural ones where the device has them).
    const voices = voicesFor(locale);
    if (!voices.length && synth.getVoices().length) setNoVoice(true);
    const host = voices[0];
    const guest = voices.find((v) => v !== host) ?? host;
    const say = (i: number) => {
      if (stopped.current || i >= talk.lines.length) return setPlaying(-1);
      const line = talk.lines[i]!;
      const u = new SpeechSynthesisUtterance(speakable(line.text, locale));
      u.lang = locale === "ar" ? "ar-SA" : "en-US";
      const v = line.speaker === "host" ? host : guest;
      if (v) u.voice = v;
      // With one voice on the device, a different pitch still tells the two apart.
      u.pitch = line.speaker === "host" ? 1 : host === guest ? 0.8 : 1;
      u.rate = 1.02 * savedRate();
      u.onend = () => say(i + 1);
      u.onerror = () => setPlaying(-1);
      setPlaying(i);
      synth.speak(u);
    };
    say(from);
  };
  const pause = () => {
    stopped.current = true;
    window.speechSynthesis?.cancel();
    setPlaying(-1);
  };

  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><Icon name="mic" size={20} /></span>
        <div className="min-w-0 flex-1">
          <h3 className="t-h3">{W.overview}</h3>
          <p className="t-sm t-muted">{W.overviewSub}</p>
        </div>
        {!talk ? (
          <button className="btn btn-primary" onClick={() => void make()} disabled={busy || !fileIds.length}>
            {busy && <span className="spinner" aria-hidden />}{busy ? W.making : W.make}
          </button>
        ) : playing >= 0 ? (
          <button className="btn btn-soft" onClick={pause}><Icon name="stop" size={18} />{W.pause}</button>
        ) : (
          <button className="btn btn-primary" onClick={() => play(0)}><Icon name="play" size={18} />{W.play}</button>
        )}
      </div>
      {error && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{error}</div>}
      {noVoice && <div className="alert alert-info" role="status"><Icon name="info" size={18} />{W.noVoice}</div>}
      {talk && (
        <>
          <strong className="t-md">{talk.title}</strong>
          <ol className="flex max-h-80 flex-col gap-2 overflow-y-auto">
            {talk.lines.map((l, i) => (
              <li key={i}>
                <button type="button" onClick={() => play(i)} className={`w-full rounded-md p-2 text-start t-sm ${playing === i ? "bg-primary-soft" : "hover:bg-surface-2"}`}>
                  <strong className={l.speaker === "host" ? "text-primary" : ""}>{l.speaker === "host" ? W.host : W.guest}: </strong>
                  {l.text}
                </button>
              </li>
            ))}
          </ol>
          <AiNote className="" />
        </>
      )}
    </section>
  );
}

const PART_SECONDS = 15 * 60;

/** An uploaded recording's action: transcribe it part by part, then save the text and its summary as notes. */
export function TranscribeFile({ file, subjectId }: { file: FileItem; subjectId: string }) {
  const { t, fmt, locale } = useI18n();
  const A = useMd().audio;
  const x = useX();
  const total = Math.max(1, Math.ceil((file.duration ?? PART_SECONDS) / PART_SECONDS));
  const [part, setPart] = useState(-1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const done = useRef<string[]>([]);
  const next = useRef(0);
  const [resumable, setResumable] = useState(false);

  const run = async () => {
    setMsg(null);
    let failedAt = -1;
    for (let n = next.current; n < total; n++) {
      setPart(n);
      try {
        const { text } = await callAI<{ text: string }>("transcribe-file", { fileId: file.id, part: n, locale });
        done.current.push(text);
        next.current = n + 1;
      } catch {
        failedAt = n;
        break;
      }
    }
    const body = done.current.join("\n\n").trim();
    if (failedAt === -1 && body) {
      const title = `${x.rec.title} · ${file.name}`;
      await addItem("notes", { subjectId, title, body, kind: "transcript" });
      try {
        const { summary } = await callAI<{ summary: string }>("summarize", { text: body.slice(0, 100_000), level: "medium", locale });
        await addItem("notes", { subjectId, title: `${x.rec.summaryOf} ${title}`, body: summary, kind: "note" });
      } catch {}
      bump("notes");
      setMsg({ ok: true, text: A.done });
      done.current = [];
      next.current = 0;
      setResumable(false);
    } else if (failedAt >= 0) {
      setMsg({ ok: false, text: fmt(A.failed, { n: failedAt + 1 }) });
      setResumable(next.current > 0);
    } else {
      setMsg({ ok: false, text: t.aiError });
    }
    setPart(-1);
  };

  return (
    <div className="flex flex-col gap-2">
      <button className="btn btn-soft !min-h-9 w-full !px-3 text-xs" onClick={() => void run()} disabled={part >= 0}>
        {part >= 0 ? <><span className="spinner" aria-hidden />{fmt(A.progress, { n: part + 1, total })}</> : <><Icon name="mic" size={16} />{resumable ? A.resume : A.transcribe}</>}
      </button>
      {msg && <p className={`t-xs ${msg.ok ? "text-success" : "text-error"}`} role="status">{msg.text}</p>}
    </div>
  );
}

/** A recording's length in seconds, read by the browser before upload (0 when it can't tell). */
export function audioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    let settled = false;
    const finish = (s: number) => { if (settled) return; settled = true; URL.revokeObjectURL(url); resolve(Number.isFinite(s) && s > 0 ? Math.round(s) : 0); };
    a.preload = "metadata";
    a.onloadedmetadata = () => {
      if (Number.isFinite(a.duration)) return finish(a.duration);
      // Recordings made in Chrome report no length until the end is sought.
      a.ondurationchange = () => Number.isFinite(a.duration) && finish(a.duration);
      a.currentTime = 1e7;
    };
    a.onerror = () => finish(0);
    setTimeout(() => finish(a.duration), 8000);
    a.src = url;
  });
}
