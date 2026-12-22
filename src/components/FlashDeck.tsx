"use client";

import { useState } from "react";
import { celebrate } from "@/lib/celebrate";
import { Icon } from "@/components/Icon";
import { MathText } from "@/components/Markdown";
import { useI18n } from "@/components/Providers";
import { usePlay } from "@/lib/dictionary-play";

export type DeckCard = { front: string; back: string };

/** Flip each card, say whether you knew it, and at the end see what you missed and practise only those.
    onDone runs once a round ends, with the count known and the total of that round. */
export function FlashDeck({ cards, onDone, extra }: { cards: DeckCard[]; onDone?: (knew: number, total: number) => void; extra?: React.ReactNode }) {
  const P = usePlay();
  const { fmt } = useI18n();
  const [round, setRound] = useState(cards);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<DeckCard[]>([]);
  const [done, setDone] = useState(false);

  const start = (list: DeckCard[]) => {
    setRound(list);
    setI(0);
    setFlipped(false);
    setMissed([]);
    setDone(false);
  };
  const mark = (knew: boolean) => {
    const nextMissed = knew ? missed : [...missed, round[i]];
    setMissed(nextMissed);
    setFlipped(false);
    if (i + 1 < round.length) setI(i + 1);
    else {
      setDone(true);
      onDone?.(round.length - nextMissed.length, round.length);
      if ((round.length - nextMissed.length) / round.length >= 0.8) celebrate("big");
    }
  };

  if (!round.length) return null;

  if (done) {
    const knew = round.length - missed.length;
    return (
      <div className="flex flex-col items-center gap-5 text-center">
        <ScoreRing value={knew} total={round.length} />
        <p className="t-h3">{!missed.length ? P.deck.allKnown : knew / round.length >= 0.5 ? P.shared.good : P.shared.tryAgain}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <span className="badge badge-success inline-flex">{fmt(P.deck.knewN, { n: knew })}</span>
          <span className="badge badge-error inline-flex">{fmt(P.deck.missedN, { n: missed.length })}</span>
        </div>
        {missed.length > 0 && (
          <ul className="flex w-full flex-col gap-2 text-start">
            {missed.map((c, k) => (
              <li key={k} className="rounded-xl border border-border p-3">
                <strong className="t-sm block"><MathText>{c.front}</MathText></strong>
                <span className="t-sm t-muted"><MathText>{c.back}</MathText></span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {missed.length > 0 && (
            <button className="btn btn-primary" onClick={() => start(missed)}>
              <Icon name="repeat" size={18} /> {fmt(P.deck.again, { n: missed.length })}
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => start(cards)}>{P.deck.restart}</button>
          {extra}
        </div>
      </div>
    );
  }

  const card = round[i];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="t-sm t-muted shrink-0">{fmt(P.shared.card, { i: i + 1, n: round.length })}</span>
        <div className="progress flex-1" aria-hidden><span style={{ inlineSize: `${(i / round.length) * 100}%` }} /></div>
      </div>
      <button
        type="button"
        className={`flip ${flipped ? "flip-on" : ""}`}
        onClick={() => setFlipped(!flipped)}
        aria-label={flipped ? P.deck.back : P.deck.front}
        aria-live="polite"
      >
        <span className="flip-inner">
          <span className="flip-face">
            <span className="t-xs t-muted">{P.deck.front}</span>
            <span className="t-h3"><MathText>{card.front}</MathText></span>
            <span className="t-xs t-muted">{P.deck.flip}</span>
          </span>
          <span className="flip-face flip-back">
            <span className="t-xs t-muted">{P.deck.back}</span>
            <span className="t-lg"><MathText>{card.back}</MathText></span>
          </span>
        </span>
      </button>
      {flipped ? (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-lg btn-ghost text-error" onClick={() => mark(false)}><Icon name="x" size={18} /> {P.deck.missed}</button>
          <button className="btn btn-lg btn-primary" onClick={() => mark(true)}><Icon name="check" size={18} /> {P.deck.knew}</button>
        </div>
      ) : (
        <button className="btn btn-lg btn-soft" onClick={() => setFlipped(true)}><Icon name="repeat" size={18} /> {P.deck.show}</button>
      )}
    </div>
  );
}

/** A ring that fills to the share of the total, with the number in the middle. */
export function ScoreRing({ value, total }: { value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="score-ring" style={{ "--p": `${pct}%` } as React.CSSProperties} role="img" aria-label={`${value} / ${total}`}>
      <div className="score-ring-in">
        <strong className="t-h1" dir="ltr">{value}<span className="t-lg t-muted">/{total}</span></strong>
        <span className="t-sm t-muted">{pct}%</span>
      </div>
    </div>
  );
}
