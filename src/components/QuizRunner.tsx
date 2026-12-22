"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MathText } from "@/components/Markdown";
import { useI18n } from "@/components/Providers";
import { ScoreRing } from "@/components/FlashDeck";
import { usePlay } from "@/lib/dictionary-play";
import type { QuizQuestion } from "@/lib/data";
import { celebrate } from "@/lib/celebrate";

const KEYS = ["أ", "ب", "ج", "د", "هـ", "و"];
const KEYS_EN = ["A", "B", "C", "D", "E", "F"];

/** One question at a time with instant feedback, then a results screen with the mistakes to review.
    `extra` adds buttons beside "try again" on the results screen; onDone runs once with the score. */
export function QuizRunner({ questions, onDone, extra }: { questions: QuizQuestion[]; onDone?: (score: number) => void; extra?: (score: number) => React.ReactNode }) {
  const P = usePlay();
  const { fmt, locale } = useI18n();
  const keys = locale === "ar" ? KEYS : KEYS_EN;
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [done, setDone] = useState(false);

  const score = questions.filter((q, k) => picked[k] === q.answer).length;
  const restart = () => {
    setI(0);
    setPicked([]);
    setDone(false);
  };

  if (done) {
    const pct = questions.length ? score / questions.length : 0;
    const wrong = questions.map((q, k) => ({ q, k })).filter(({ q, k }) => picked[k] !== q.answer);
    return (
      <div className="flex flex-col items-center gap-5 text-center">
        <p className="t-sm t-muted">{P.shared.resultTitle}</p>
        <ScoreRing value={score} total={questions.length} />
        <p className="t-h3">{pct >= 0.8 ? P.shared.great : pct >= 0.5 ? P.shared.good : P.shared.tryAgain}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn btn-ghost" onClick={restart}><Icon name="repeat" size={18} /> {P.shared.retry}</button>
          {extra?.(score)}
        </div>
        {wrong.length > 0 && (
          <div className="flex w-full flex-col gap-3 text-start">
            <h2 className="t-h3">{P.shared.review}</h2>
            {wrong.map(({ q, k }) => (
              <div key={k} className="rounded-xl border border-border p-4">
                <p className="t-md font-semibold">{k + 1}. <MathText>{q.question}</MathText></p>
                {picked[k] !== undefined && <p className="t-sm mt-2 text-error">{fmt(P.shared.yourAnswer, { a: q.options[picked[k]] ?? "" })}</p>}
                <p className="t-sm mt-1 text-success">{fmt(P.shared.correct, { a: q.options[q.answer] ?? "" })}</p>
                {q.explanation && <p className="t-sm t-muted mt-2"><MathText>{q.explanation}</MathText></p>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const q = questions[i];
  const choice = picked[i];
  const answered = choice !== undefined;
  const last = i + 1 >= questions.length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="t-sm t-muted shrink-0">{fmt(P.shared.question, { i: i + 1, n: questions.length })}</span>
        <div className="progress flex-1" aria-hidden><span style={{ inlineSize: `${((i + (answered ? 1 : 0)) / questions.length) * 100}%` }} /></div>
      </div>
      <h2 className="t-h3"><MathText>{q.question}</MathText></h2>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label={q.question}>
        {q.options.map((opt, j) => {
          const cls = !answered ? "" : j === q.answer ? "opt-right" : j === choice ? "opt-wrong" : "";
          return (
            <button
              key={j}
              type="button"
              role="radio"
              aria-checked={choice === j}
              className={`opt ${cls}`}
              disabled={answered}
              onClick={() => setPicked(Object.assign([...picked], { [i]: j }))}
            >
              <span className="opt-key" aria-hidden>{keys[j] ?? j + 1}</span>
              <span className="t-md flex-1"><MathText>{opt}</MathText></span>
              {answered && j === q.answer && <Icon name="check" size={18} />}
              {answered && j === choice && j !== q.answer && <Icon name="x" size={18} />}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`alert ${choice === q.answer ? "alert-success" : "alert-error"} flex-col`} role="status">
          <strong>{choice === q.answer ? P.shared.right : fmt(P.shared.wrong, { a: q.options[q.answer] ?? "" })}</strong>
          {q.explanation && <span className="t-muted"><MathText>{q.explanation}</MathText></span>}
        </div>
      )}
      <button
        className="btn btn-lg btn-primary"
        disabled={!answered}
        onClick={() => {
          if (!last) return setI(i + 1);
          setDone(true);
          onDone?.(score);
          if (questions.length && score / questions.length >= 0.8) celebrate("big");
        }}
      >
        {last ? P.shared.finish : P.shared.next}
      </button>
    </div>
  );
}
