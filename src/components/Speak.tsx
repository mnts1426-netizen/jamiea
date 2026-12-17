"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { useX } from "@/lib/dictionary-extra";
import { useI18n } from "@/components/Providers";
import { usePlay } from "@/lib/dictionary-play";
import { preferredVoice, RATES, savedRate, speakable, voicesFor } from "@/lib/voice";

/** Reads a text aloud with the best voice the device has (natural voices where available), with a speed
    and voice choice the student keeps. Free, and it works offline with the device's own voices. */
export function Speak({ text }: { text: string }) {
  const x = useX();
  const V = usePlay().voice;
  const { locale } = useI18n();
  const [on, setOn] = useState(false);
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState("");
  const [tried, setTried] = useState(false);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => {
      const list = voicesFor(locale);
      setVoices(list);
      setVoice(preferredVoice(locale)?.name ?? "");
    };
    load();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRate(savedRate());
    synth.addEventListener?.("voiceschanged", load);
    return () => {
      synth.removeEventListener?.("voiceschanged", load);
      synth.cancel();
    };
  }, [locale]);

  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;

  const start = (r = rate, name = voice) => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const v = voices.find((x) => x.name === name);
    // Long text is read in sentences: some browsers stop a single long utterance after a few seconds.
    const parts = speakable(text, locale).split(/(?<=[.!؟?\n،:])\s+/).filter((p) => p.trim());
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = v?.lang ?? (locale === "ar" ? "ar-SA" : "en-US");
      if (v) u.voice = v;
      u.rate = r;
      if (i === parts.length - 1) u.onend = () => setOn(false);
      synth.speak(u);
    });
    setOn(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        className="btn btn-soft btn-sm"
        onClick={() => {
          if (on) {
            window.speechSynthesis.cancel();
            setOn(false);
          } else {
            setTried(true);
            start();
          }
        }}
      >
        <Icon name={on ? "stop" : "play"} size={16} /> {on ? x.stopListening : x.listen}
      </button>
      <button
        className="btn btn-ghost btn-sm tabular-nums"
        dir="ltr"
        aria-label={V.speed}
        title={V.speed}
        onClick={() => {
          const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length]!;
          setRate(next);
          localStorage.setItem("ttsRate", String(next));
          if (on) start(next);
        }}
      >
        {rate}×
      </button>
      {voices.length > 1 && (
        <select
          className="input !min-h-9 !w-auto max-w-44 !py-0 t-xs"
          aria-label={V.voice}
          value={voice}
          onChange={(e) => {
            setVoice(e.target.value);
            localStorage.setItem(`voice-${locale}`, e.target.value);
            if (on) start(rate, e.target.value);
          }}
        >
          {voices.map((v) => (
            <option key={v.name} value={v.name}>{v.name.replace(/^(Microsoft|Google)\s*/, "").replace(/\s*\(.*\)$/, "")}</option>
          ))}
        </select>
      )}
      {tried && voices.length === 0 && <p className="t-xs t-muted basis-full" role="status">{V.noVoice}</p>}
    </div>
  );
}
