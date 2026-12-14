"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Markdown } from "@/components/Markdown";
import { callAI } from "@/lib/data";

type Msg = { role: "user" | "assistant"; content: string };

export function AssistantPanel({ open, onClose, subject }: { open: boolean; onClose: () => void; subject?: string }) {
  const { t, locale } = useI18n();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Newer browsers return a Promise from scrollIntoView; an effect must return nothing or a cleanup function.
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const { reply } = await callAI<{ reply: string }>("chat", { messages: next.slice(-20), locale, subject });
      setMsgs([...next, { role: "assistant", content: reply }]);
    } catch {
      setError(t.aiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={onClose}
      />
      <aside
        aria-hidden={!open}
        className={`fixed inset-y-0 end-0 z-50 flex w-full max-w-md flex-col gap-4 border-s border-line bg-card p-5 shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-acc-soft text-acc">
            <Icon name="sparkle" />
          </div>
          <strong className="flex-1">{t.assistant}</strong>
          <button className="btn btn-ghost !min-h-10 !px-2.5" onClick={onClose} aria-label={t.close}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
          {msgs.length === 0 && <p className="rounded-2xl bg-bg p-4 text-sm text-mute">{t.chatEmpty}</p>}
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="max-w-[85%] self-start rounded-2xl rounded-ss-sm bg-acc px-4 py-3 text-sm text-acc-ink">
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
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.chatPlaceholder} aria-label={t.chatPlaceholder} />
          <button className="btn btn-primary !px-3" disabled={busy || !input.trim()} aria-label={t.send}>
            <Icon name="send" size={18} className="rtl:-scale-x-100" />
          </button>
        </form>
      </aside>
    </>
  );
}
