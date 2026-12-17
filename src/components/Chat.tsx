"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Markdown } from "@/components/Markdown";
import { callAI } from "@/lib/data";
import { shrinkImage } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";
import { useTr } from "@/lib/dictionary-trust";

type Msg = { role: "user" | "assistant"; content: string; image?: string };

/** The study chat: general questions, questions answered from chosen files, and photos of problems to solve. */
export function Chat({ subject, fileIds = [], empty, starters = [] }: { subject?: string; fileIds?: string[]; empty?: string; starters?: string[] }) {
  const { t, locale } = useI18n();
  const x = useX();
  const aiNote = useTr().aiNote;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [image, setImage] = useState<{ data: string; type: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const pick = useRef<HTMLInputElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  const send = async (typed?: string) => {
    const text = typed ?? (input.trim() || (image ? x.solveThis : ""));
    if (!text || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: text, image: image ? `data:${image.type};base64,${image.data}` : undefined }];
    setMsgs(next);
    setInput("");
    const img = image;
    setImage(null);
    setBusy(true);
    setError("");
    try {
      const { reply } = await callAI<{ reply: string }>("chat", {
        messages: next.slice(-20).map(({ role, content }) => ({ role, content })),
        locale,
        subject,
        fileIds,
        image: img ?? undefined,
      });
      setMsgs([...next, { role: "assistant", content: reply }]);
    } catch {
      setError(t.aiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        {msgs.length === 0 && <p className="rounded-2xl bg-bg p-4 text-sm text-mute">{empty ?? t.chatEmpty}</p>}
        {msgs.length === 0 && starters.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {starters.map((q) => (
              <button key={q} type="button" className="btn btn-soft btn-sm" onClick={() => void send(q)} disabled={busy}>{q}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex max-w-[85%] flex-col gap-2 self-start rounded-2xl rounded-ss-sm bg-acc px-4 py-3 text-sm text-acc-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {m.image && <img src={m.image} alt="" className="max-h-48 rounded-xl" />}
              {m.content}
            </div>
          ) : (
            <div key={i} className="rounded-2xl bg-bg p-4">
              <Markdown>{m.content}</Markdown>
            </div>
          ),
        )}
        {busy && <p className="animate-pulse text-sm text-mute">{t.working}</p>}
        {error && <p className="text-sm text-bad">{error}</p>}
        <div ref={end} />
      </div>
      {image && (
        <div className="flex items-center gap-2 rounded-xl bg-bg p-2 text-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:${image.type};base64,${image.data}`} alt="" className="h-12 rounded-lg" />
          <span className="flex-1 text-mute">{x.photoReady}</span>
          <button onClick={() => setImage(null)} aria-label={t.delete} className="text-mute">
            <Icon name="x" size={16} />
          </button>
        </div>
      )}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <button type="button" className="btn btn-ghost !px-3" onClick={() => pick.current?.click()} aria-label={x.attachPhoto} title={x.attachPhoto}>
          <Icon name="image" size={18} />
        </button>
        <input
          ref={pick}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) setImage(await shrinkImage(f).catch(() => null));
          }}
        />
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.chatPlaceholder} aria-label={t.chatPlaceholder} />
        <button className="btn btn-primary !px-3" disabled={busy || (!input.trim() && !image)} aria-label={t.send}>
          <Icon name="send" size={18} className="rtl:-scale-x-100" />
        </button>
      </form>
      <p className="t-xs t-muted text-center">{aiNote}</p>
    </div>
  );
}
