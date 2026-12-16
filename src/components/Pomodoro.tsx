"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/Providers";
import { addItem, todayKey } from "@/lib/data";
import { AmbientPicker } from "@/components/AmbientPicker";

const FOCUS = 25 * 60;
const BREAK = 5 * 60;

export function Pomodoro() {
  const { t, fmt } = useI18n();
  const [left, setLeft] = useState(FOCUS);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const [session, setSession] = useState(1);
  const state = useRef({ left: FOCUS, phase: "focus" as "focus" | "break", labels: { focus: t.focus, brk: t.breakTime } });
  useEffect(() => {
    state.current.labels = { focus: t.focus, brk: t.breakTime };
  }, [t]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const s = state.current;
      if (s.left > 1) {
        s.left -= 1;
        setLeft(s.left);
        return;
      }
      // A phase ended: record focus time, notify the device, switch phase.
      const finishedFocus = s.phase === "focus";
      if (finishedFocus) void addItem("sessions", { minutes: 25, day: todayKey() });
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(finishedFocus ? s.labels.brk : s.labels.focus);
      }
      s.phase = finishedFocus ? "break" : "focus";
      s.left = finishedFocus ? BREAK : FOCUS;
      setPhase(s.phase);
      setLeft(s.left);
      if (!finishedFocus) setSession((n) => (n % 4) + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const start = () => {
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
    setRunning(!running);
  };

  const reset = () => {
    setRunning(false);
    state.current.phase = "focus";
    state.current.left = FOCUS;
    setPhase("focus");
    setLeft(FOCUS);
  };

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const total = phase === "focus" ? FOCUS : BREAK;

  return (
    <div className="card flex h-full flex-col items-center gap-3 p-6">
      <span className="self-stretch text-sm font-semibold">{t.pomodoro}</span>
      <div className="relative flex size-36 items-center justify-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="45" fill="none" stroke="var(--acc-soft)" strokeWidth="6" />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={phase === "focus" ? "var(--acc)" : "var(--ok)"}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={283}
            strokeDashoffset={283 * (left / total)}
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
        </svg>
        <span dir="ltr" className="text-4xl font-bold tabular-nums">
          {mm}:{ss}
        </span>
      </div>
      <span className="text-xs text-mute">
        {phase === "focus" ? t.focus : t.breakTime} · {fmt(t.sessionOf, { n: session })}
      </span>
      <div className="flex w-full gap-2">
        <button className="btn btn-soft flex-1" onClick={start}>
          {running ? t.pause : t.start}
        </button>
        <button className="btn btn-ghost" onClick={reset}>
          {t.reset}
        </button>
      </div>
      <AmbientPicker compact />
      <div className="flex w-full justify-between t-sm">
        <Link href="/focus" className="link">{t.fx.navFocus}</Link>
        <Link href="/progress" className="link">{t.fx.navProgress}</Link>
      </div>
    </div>
  );
}
