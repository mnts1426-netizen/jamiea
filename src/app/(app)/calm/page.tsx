"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/ui";
import { useJoy } from "@/lib/dictionary-joy";

/* A calm screen before an exam: guided breathing (in 4 seconds, hold 4, out 6) for six rounds,
   then a few short tips. Nothing to load, nothing to save, works offline. */

const PHASES = [
  { key: "inhale", s: 4, scale: 1 },
  { key: "hold", s: 4, scale: 1 },
  { key: "exhale", s: 6, scale: 0.7 },
] as const;
const ROUNDS = 6;

export default function CalmPage() {
  const J = useJoy().calm;
  const { fmt } = useI18n();
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!running) return;
    const phase = PHASES[step % PHASES.length];
    const id = window.setTimeout(() => {
      if (step + 1 >= ROUNDS * PHASES.length) {
        setRunning(false);
        setFinished(true);
      } else setStep(step + 1);
    }, phase.s * 1000);
    return () => window.clearTimeout(id);
  }, [running, step]);

  const phase = PHASES[step % PHASES.length];
  const round = Math.floor(step / PHASES.length) + 1;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={J.title} sub={J.sub} icon="heart" />

      <section className="card flex flex-col items-center gap-5 p-6 text-center" aria-live="polite">
        <div className="breath">
          <div className="breath-dot" style={{ "--s": running ? phase.scale : 0.7, "--d": `${running ? phase.s : 0.6}s` } as React.CSSProperties}>
            {running ? J[phase.key] : <Icon name="heart" size={32} />}
          </div>
        </div>
        {running && <p className="t-sm t-muted">{fmt(J.rounds, { n: round, t: ROUNDS })}</p>}
        {finished && !running && <p className="t-md font-semibold text-success">{J.done}</p>}
        <button
          className={`btn btn-lg ${running ? "btn-ghost" : "btn-primary"}`}
          onClick={() => {
            setFinished(false);
            setStep(0);
            setRunning(!running);
          }}
        >
          {running ? J.stop : J.start}
        </button>
      </section>

      <section className="card flex flex-col gap-3 p-6">
        <h2 className="t-h3">{J.tipsTitle}</h2>
        <ul className="flex flex-col gap-2">
          {J.tips.map((tip) => (
            <li key={tip} className="flex items-start gap-3 t-md">
              <Icon name="check" size={18} className="mt-1 shrink-0 text-success" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        <Link href="/review" className="btn btn-soft self-start"><Icon name="cards" size={18} /> {J.review}</Link>
      </section>
    </div>
  );
}
