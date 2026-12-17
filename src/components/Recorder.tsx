"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { addItem, callAI } from "@/lib/data";
import { blobToBase64 } from "@/lib/study";
import { bump } from "@/lib/activity";
import { useX } from "@/lib/dictionary-extra";

/* Records a lecture in the browser and turns it into text, part by part (every 10 minutes),
   so each part stays small enough for one request. The transcript and its summary are saved as notes. */

const PART_MS = 10 * 60 * 1000;

export function Recorder({ subjectId, onDone }: { subjectId: string; onDone: () => void }) {
  const { t, locale } = useI18n();
  const x = useX();
  const [state, setState] = useState<"idle" | "rec" | "saving">("idle");
  const [secs, setSecs] = useState(0);
  const [parts, setParts] = useState<string[]>([]);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const texts = useRef<string[]>([]);
  // Phones stop the microphone when the screen locks, so keep the screen on while recording.
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    if (state !== "rec") return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [state]);
  useEffect(() => () => stream.current?.getTracks().forEach((tr) => tr.stop()), []);

  const transcribe = (blob: Blob, seconds: number) => {
    setPending((n) => n + 1);
    queue.current = queue.current.then(async () => {
      try {
        const data = await blobToBase64(blob);
        const { text } = await callAI<{ text: string }>("transcribe", { data, type: blob.type || "audio/webm", locale, seconds: Math.round(seconds) });
        texts.current = [...texts.current, text];
        setParts(texts.current);
      } catch {
        setError(t.aiError);
      } finally {
        setPending((n) => n - 1);
      }
    });
  };

  const startPart = () => {
    if (!stream.current) return;
    const type = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m));
    const r = new MediaRecorder(stream.current, { mimeType: type, audioBitsPerSecond: 24000 });
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    let began = 0;
    r.onstart = () => {
      began = performance.now();
    };
    r.onstop = () => transcribe(new Blob(chunks, { type: r.mimeType }), began ? (performance.now() - began) / 1000 : 0);
    r.start();
    rec.current = r;
    setTimeout(() => {
      if (rec.current === r && r.state === "recording") {
        r.stop();
        startPart();
      }
    }, PART_MS);
  };

  const start = async () => {
    setError("");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setError(x.rec.noMic);
    }
    wake.current = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock
      ?.request("screen")
      .catch(() => null) ?? null;
    texts.current = [];
    setParts([]);
    setSecs(0);
    setState("rec");
    startPart();
  };

  const stop = async () => {
    const r = rec.current;
    rec.current = null;
    r?.stop();
    stream.current?.getTracks().forEach((tr) => tr.stop());
    void wake.current?.release().catch(() => undefined);
    wake.current = null;
    setState("saving");
    await new Promise((res) => setTimeout(res, 300));
    await queue.current;
    const body = texts.current.join("\n\n");
    if (body.trim()) {
      const title = `${x.rec.title} · ${new Date().toLocaleDateString(locale === "ar" ? "ar-SA" : "en-GB")}`;
      await addItem("notes", { subjectId, title, body, kind: "transcript" });
      try {
        const { summary } = await callAI<{ summary: string }>("summarize", { text: body, level: "medium", locale });
        await addItem("notes", { subjectId, title: `${x.rec.summaryOf} ${title}`, body: summary, kind: "note" });
      } catch {}
      bump("notes");
    }
    setState("idle");
    onDone();
  };

  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className={`flex size-24 items-center justify-center rounded-full ${state === "rec" ? "animate-pulse bg-bad-soft text-bad" : "bg-acc-soft text-acc"}`}>
        <Icon name="mic" size={40} />
      </div>
      <strong className="t-h2" dir="ltr">
        {mm}:{ss}
      </strong>
      <p className="max-w-sm t-sm text-mute">{x.rec.hint}</p>
      {error && <p className="text-sm text-bad">{error}</p>}
      {state === "idle" && (
        <button className="btn btn-primary btn-lg" onClick={start}>
          <Icon name="mic" size={18} /> {x.rec.start}
        </button>
      )}
      {state === "rec" && (
        <button className="btn btn-danger btn-lg" onClick={stop}>
          <Icon name="stop" size={18} /> {x.rec.stop}
        </button>
      )}
      {state === "saving" && <p className="animate-pulse t-sm text-mute">{x.rec.saving}</p>}
      {(parts.length > 0 || pending > 0) && (
        <p className="t-xs text-mute">{x.rec.parts.replace("{n}", String(parts.length)).replace("{p}", String(pending))}</p>
      )}
    </div>
  );
}
