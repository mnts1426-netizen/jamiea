"use client";

import Link from "next/link";
import { celebrate } from "@/lib/celebrate";
import { useEffect, useRef, useState } from "react";
import { askNotifications, notify } from "@/lib/device";
import { useI18n } from "@/components/Providers";
import { addItem, todayKey } from "@/lib/data";
import { AmbientPicker } from "@/components/AmbientPicker";

const FOCUS = 25 * 60;
const BREAK = 5 * 60;

type Saved = { phase: "focus" | "break"; session: number; endAt: number | null; left: number };
const KEY = "pomodoro";
const read = (): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
  } catch {
    return null;
  }
};

/* The clock runs from an end time saved in this browser, not by counting ticks. So it stays right when the
   screen turns off, the tab sleeps or the page reloads, and catches up (recording any finished focus) on return. */
export function Pomodoro() {
  const { t, fmt } = useI18n();
  const [st, setSt] = useState<Saved>({ phase: "focus", session: 1, endAt: null, left: FOCUS });
  const [now, setNow] = useState(0);
  const labels = useRef({ focus: t.focus, brk: t.breakTime });
  useEffect(() => {
    labels.current = { focus: t.focus, brk: t.breakTime };
  }, [t]);

  const save = (next: Saved) => {
    setSt(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  // Restore a running or paused timer after a reload.
  useEffect(() => {
    const saved = read();
    /* eslint-disable react-hooks/set-state-in-effect */
    if (saved) setSt(saved);
    setNow(Date.now());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const running = st.endAt !== null;

  // Tick while running, and straight away when the student comes back to the page.
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [running]);

  // A phase ended (perhaps more than one while the screen was off): record focus, notify, move on.
  useEffect(() => {
    if (st.endAt === null || now < st.endAt) return;
    let { phase, session, endAt } = st;
    let finishedFocus = false;
    while (endAt <= now) {
      if (phase === "focus") {
        finishedFocus = true;
        void addItem("sessions", { minutes: 25, day: todayKey() });
        if (document.visibilityState === "visible") celebrate("big");
        phase = "break";
        endAt += BREAK * 1000;
      } else {
        phase = "focus";
        session = (session % 4) + 1;
        endAt += FOCUS * 1000;
      }
    }
    void notify(finishedFocus && phase === "break" ? labels.current.brk : labels.current.focus, undefined, "/focus");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    save({ phase, session, endAt, left: Math.ceil((endAt - now) / 1000) });
  }, [now, st]);

  const left = st.endAt === null ? st.left : Math.max(0, Math.ceil((st.endAt - now) / 1000));
  const phase = st.phase;
  const session = st.session;

  const start = () => {
    void askNotifications();
    const at = Date.now();
    setNow(at);
    if (running) save({ ...st, endAt: null, left });
    else save({ ...st, endAt: at + left * 1000 });
  };

  const reset = () => save({ phase: "focus", session: 1, endAt: null, left: FOCUS });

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
