"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { useX } from "@/lib/dictionary-extra";
import { useI18n } from "@/components/Providers";

/** Reads a text aloud with the device's own voice, so a summary can be heard like a short podcast. Free and offline. */
export function Speak({ text }: { text: string }) {
  const x = useX();
  const { locale } = useI18n();
  const [on, setOn] = useState(false);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;

  const start = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const plain = text.replace(/[#*_`>|]/g, " ").replace(/\[(.*?)\]\(.*?\)/g, "$1");
    const lang = locale === "ar" ? "ar" : "en";
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    // Long text is read in sentences: some browsers stop a single long utterance after a few seconds.
    const parts = plain.split(/(?<=[.!؟?\n])\s+/).filter((p) => p.trim());
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = locale === "ar" ? "ar-SA" : "en-US";
      if (voice) u.voice = voice;
      u.rate = 1;
      if (i === parts.length - 1) u.onend = () => setOn(false);
      synth.speak(u);
    });
    setOn(true);
  };

  return (
    <button
      className="btn btn-soft btn-sm"
      onClick={() => {
        if (on) {
          window.speechSynthesis.cancel();
          setOn(false);
        } else start();
      }}
    >
      <Icon name={on ? "stop" : "play"} size={16} /> {on ? x.stopListening : x.listen}
    </button>
  );
}
