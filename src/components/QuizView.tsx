"use client";

import { useState } from "react";
import { useI18n } from "@/components/Providers";
import type { QuizQuestion } from "@/lib/data";
import { MathText } from "@/components/Markdown";
import { celebrate } from "@/lib/celebrate";

/** onCheck runs once when the student checks their answers, with the questions they got wrong. */
export function QuizView({ questions, onCheck }: { questions: QuizQuestion[]; onCheck?: (score: number, wrong: string[]) => void }) {
  const { t, fmt } = useI18n();
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const score = questions.filter((q, i) => picked[i] === q.answer).length;

  return (
    <div className="flex flex-col gap-5">
      {checked && (
        <div className="rounded-2xl bg-acc-soft p-4 text-center text-lg font-bold text-acc">{fmt(t.score, { s: score, t: questions.length })}</div>
      )}
      {questions.map((q, i) => (
        <fieldset key={i} className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold">
            {i + 1}. <MathText>{q.question}</MathText>
          </legend>
          {q.options.map((opt, j) => {
            const state = !checked ? "" : j === q.answer ? "border-ok bg-ok-soft" : picked[i] === j ? "border-bad bg-bad-soft" : "";
            return (
              <label key={j} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-line px-3 text-sm ${state}`}>
                <input
                  type="radio"
                  name={`q${i}`}
                  checked={picked[i] === j}
                  disabled={checked}
                  onChange={() => setPicked({ ...picked, [i]: j })}
                  className="accent-[var(--acc)]"
                />
                <MathText>{opt}</MathText>
              </label>
            );
          })}
          {checked && (
            <p className="rounded-xl bg-bg p-3 text-sm text-mute">
              <strong className="text-ink">{t.explanation}: </strong>
              <MathText>{q.explanation}</MathText>
            </p>
          )}
        </fieldset>
      ))}
      <button
        className="btn btn-primary sticky bottom-0"
        onClick={() => {
          if (checked) {
            setPicked({});
            setChecked(false);
          } else {
            setChecked(true);
            if (questions.length && score / questions.length >= 0.8) celebrate("big");
            onCheck?.(score, questions.filter((q, i) => picked[i] !== q.answer).map((q) => `${q.question} — ${q.options[q.answer] ?? ""}`.slice(0, 300)));
          }
        }}
      >
        {checked ? t.retry : t.check}
      </button>
    </div>
  );
}
