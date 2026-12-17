"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { MathText } from "@/components/Markdown";
import { useI18n } from "@/components/Providers";
import { usePlay } from "@/lib/dictionary-play";

export type Deck = { title: string; slides: { title: string; bullets: string[]; note?: string }[] };
export type Infographic = { title: string; subtitle: string; stats: { value: string; label: string }[]; sections: { heading: string; points: string[] }[]; takeaway: string };

/** A slide deck: one slide at a time, arrow keys or buttons to move, and full screen for presenting. */
export function SlideDeck({ deck }: { deck: Deck }) {
  const { locale } = useI18n();
  const V = usePlay().visuals;
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const n = deck.slides.length;
  const s = deck.slides[i];
  const rtl = locale === "ar";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const fwd = rtl ? "ArrowLeft" : "ArrowRight";
      const back = rtl ? "ArrowRight" : "ArrowLeft";
      if (e.key === fwd || e.key === " ") setI((k) => Math.min(n - 1, k + 1));
      if (e.key === back) setI((k) => Math.max(0, k - 1));
      if (e.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n, rtl]);

  if (!s) return null;
  return (
    <div className={full ? "slide-full" : "flex flex-col gap-3"}>
      <div className="slide" aria-roledescription="slide" aria-label={`${i + 1} / ${n}`}>
        <span className="t-xs t-muted">{i === 0 ? deck.title : `${i + 1} / ${n}`}</span>
        <h2 className="slide-title"><MathText>{s.title}</MathText></h2>
        <ul className="flex flex-col gap-3">
          {s.bullets.map((b, k) => (
            <li key={k} className="slide-bullet"><span className="slide-dot" aria-hidden /> <MathText>{b}</MathText></li>
          ))}
        </ul>
      </div>
      {s.note && !full && <p className="t-sm t-muted"><Icon name="mic" size={14} className="inline" /> {s.note}</p>}
      <div className="flex items-center gap-2">
        <button className="btn btn-ghost btn-icon" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label={V.prev}>
          <Icon name={rtl ? "chevronRight" : "chevronLeft"} size={18} />
        </button>
        <div className="progress flex-1" aria-hidden><span style={{ inlineSize: `${((i + 1) / n) * 100}%` }} /></div>
        <button className="btn btn-ghost btn-icon" onClick={() => setI(Math.min(n - 1, i + 1))} disabled={i === n - 1} aria-label={V.next}>
          <Icon name={rtl ? "chevronLeft" : "chevronRight"} size={18} />
        </button>
        <button className="btn btn-soft btn-icon" onClick={() => setFull(!full)} aria-label={full ? V.exitFull : V.full} title={full ? V.exitFull : V.full}>
          <Icon name={full ? "x" : "grid"} size={18} />
        </button>
      </div>
    </div>
  );
}

/** An infographic: a title band, big numbers, and short sections in a grid. */
export function InfographicView({ info }: { info: Infographic }) {
  const tones = ["blue", "mint", "violet", "orange", "pink", "teal"];
  return (
    <div className="info">
      <header className="info-head">
        <h2 className="t-h2"><MathText>{info.title}</MathText></h2>
        <p className="t-md">{info.subtitle}</p>
      </header>
      {info.stats.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {info.stats.slice(0, 4).map((st, k) => (
            <div key={k} className={`info-stat subj-${tones[k % tones.length]}`}>
              <strong className="t-h2"><MathText>{st.value}</MathText></strong>
              <span className="t-xs">{st.label}</span>
            </div>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {info.sections.map((sec, k) => (
          <section key={k} className={`info-sec subj-${tones[(k + 1) % tones.length]}`}>
            <h3 className="t-md font-bold"><span className="info-num">{k + 1}</span> {sec.heading}</h3>
            <ul className="flex flex-col gap-1">
              {sec.points.map((p, j) => <li key={j} className="t-sm">• <MathText>{p}</MathText></li>)}
            </ul>
          </section>
        ))}
      </div>
      <p className="info-take t-md"><Icon name="bulb" size={18} className="inline" /> {info.takeaway}</p>
    </div>
  );
}

export const deckToMarkdown = (d: Deck) =>
  d.slides.map((s, i) => `## ${i + 1}. ${s.title}\n${s.bullets.map((b) => `- ${b}`).join("\n")}${s.note ? `\n\n> ${s.note}` : ""}`).join("\n\n");

export const infoToMarkdown = (f: Infographic) =>
  [
    `**${f.subtitle}**`,
    f.stats.length ? f.stats.map((s) => `- **${s.value}**: ${s.label}`).join("\n") : "",
    ...f.sections.map((s) => `### ${s.heading}\n${s.points.map((p) => `- ${p}`).join("\n")}`),
    `> ${f.takeaway}`,
  ]
    .filter(Boolean)
    .join("\n\n");
