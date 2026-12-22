"use client";

import Link from "next/link";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { useJoy } from "@/lib/dictionary-joy";
import { dayKey, type Session } from "@/lib/data";
import { fromKey } from "@/lib/dates";

/* A study companion: a plant that grows with every minute of study, from a seed to a fruit tree.
   If the student stays away it only rests (droops and fades a little); it never dies and never scolds,
   so coming back feels welcome instead of guilty. */

/** Minutes of study needed for each stage. */
export const PLANT_STAGES = [0, 30, 120, 300, 600, 1200, 2400];

export function plantOf(sessions: Session[], now = new Date()) {
  const minutes = sessions.reduce((n, s) => n + (s.minutes || 0), 0);
  let stage = 0;
  PLANT_STAGES.forEach((m, i) => { if (minutes >= m) stage = i; });
  const last = sessions.reduce((d, s) => (s.day > d ? s.day : d), "");
  const away = last ? Math.round((fromKey(dayKey(now)).getTime() - fromKey(last).getTime()) / 864e5) : 0;
  const mood: "healthy" | "thirsty" | "resting" = !last || away <= 1 ? "healthy" : away <= 3 ? "thirsty" : "resting";
  return { minutes, stage, mood, away, toNext: stage < PLANT_STAGES.length - 1 ? PLANT_STAGES[stage + 1] - minutes : 0 };
}

const LEAF = "M0 0 C 6 -6, 16 -6, 20 0 C 16 6, 6 6, 0 0 Z";

/** The drawing alone, for the dashboard card and the weekly recap. */
export function PlantArt({ stage, mood = "healthy", size = 120 }: { stage: number; mood?: "healthy" | "thirsty" | "resting"; size?: number }) {
  const leaf = (x: number, y: number, angle: number, scale = 1, key?: string) => (
    <path key={key ?? `${x}-${y}-${angle}`} d={LEAF} transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} fill="var(--success)" />
  );
  const tree = stage >= 5;
  const stemTop = [92, 84, 70, 58, 52][Math.min(stage, 4)];
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={`plant plant-${mood}`} aria-hidden="true">
      {/* pot and soil */}
      <path d="M36 96 H84 L78 116 H42 Z" fill="var(--subj-orange)" />
      <rect x="32" y="91" width="56" height="8" rx="3" fill="var(--subj-orange)" />
      <ellipse cx="60" cy="93" rx="24" ry="3.5" fill="var(--text-2)" opacity="0.55" />
      <g className="plant-body">
        {stage === 0 && (
          <g>
            <ellipse cx="60" cy="90" rx="5" ry="3" fill="var(--text-2)" />
            <path d="M60 89 C 60 86, 60 85, 60 83" stroke="var(--success)" strokeWidth="2" fill="none" strokeLinecap="round" />
            {[leaf(60, 84, -150, 0.45, "s1"), leaf(60, 84, -30, 0.45, "s2")]}
          </g>
        )}
        {stage >= 1 && !tree && (
          <>
            <path d={`M60 92 C 59 ${(92 + stemTop) / 2}, 61 ${(92 + stemTop) / 2}, 60 ${stemTop}`} stroke="var(--success)" strokeWidth="3" fill="none" strokeLinecap="round" />
            {leaf(60, stemTop + 2, -150, 0.8, "a")}
            {leaf(60, stemTop + 2, -30, 0.8, "b")}
            {stage >= 2 && [leaf(60, 80, -160, 1, "c"), leaf(60, 76, -20, 1, "d")]}
            {stage >= 3 && [leaf(60, 68, -165, 1.1, "e"), leaf(60, 64, -15, 1.1, "f")]}
            {stage >= 4 && [
              <circle key="f1" cx="60" cy={stemTop - 3} r="5" fill="var(--subj-pink)" />,
              <circle key="f1c" cx="60" cy={stemTop - 3} r="2" fill="var(--subj-yellow)" />,
              <circle key="f2" cx="44" cy="62" r="3.5" fill="var(--subj-pink)" />,
              <circle key="f3" cx="77" cy="58" r="3.5" fill="var(--subj-pink)" />,
            ]}
          </>
        )}
        {tree && (
          <>
            <path d="M57 92 L58 60 L62 60 L63 92 Z" fill="var(--subj-orange)" />
            <path d="M60 70 L48 58 M60 66 L72 54" stroke="var(--subj-orange)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="60" cy="42" r="22" fill="var(--success)" />
            <circle cx="42" cy="52" r="14" fill="var(--success)" />
            <circle cx="78" cy="50" r="15" fill="var(--success)" />
            <circle cx="60" cy="38" r="12" fill="var(--success)" opacity="0.75" />
            {stage >= 6 && [[48, 44], [66, 34], [74, 52], [55, 56], [38, 54]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill="var(--subj-coral)" />
            ))}
          </>
        )}
      </g>
    </svg>
  );
}

/** The dashboard card: the plant, its stage, a kind word and the way to water it. */
export function StudyPlant({ sessions, ready }: { sessions: Session[]; ready: boolean }) {
  const J = useJoy().plant;
  const { fmt } = useI18n();
  if (!ready) return <div className="card skeleton min-h-56" />;
  const p = plantOf(sessions);
  const line = p.mood === "healthy" ? J.healthy : p.mood === "thirsty" ? J.thirsty : J.resting;
  return (
    <div className="card flex flex-col items-center gap-2 p-6 text-center">
      <span className="t-sm flex items-center gap-2 self-start font-semibold"><Icon name="leaf" size={18} className="text-success" />{J.title}</span>
      <PlantArt stage={p.stage} mood={p.mood} />
      <strong className="t-md">{J.stages[p.stage]}</strong>
      <p className="t-sm t-muted">{line}</p>
      <p className="t-xs t-muted">{p.toNext > 0 ? fmt(J.next, { n: Math.ceil(p.toNext), stage: J.stages[p.stage + 1] }) : J.max}</p>
      {p.mood !== "healthy" && <Link href="/focus" className="btn btn-soft btn-sm mt-1">{J.water}</Link>}
    </div>
  );
}
