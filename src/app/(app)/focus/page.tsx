"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { celebrate } from "@/lib/celebrate";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { AmbientPicker } from "@/components/AmbientPicker";
import { StudyBuddy } from "@/components/StudyBuddy";
import { addItem, todayKey, useCol, type Subject } from "@/lib/data";
import { sessionPoints } from "@/lib/points";
import { playAmbient } from "@/lib/ambient";
import { askNotifications, isIOS, keepAwake, notify } from "@/lib/device";
import { useM } from "@/lib/dictionary-mobile";

const LENGTHS = [25, 45, 60, 90];
const BREAKS = [5, 10, 15];
type Phase = "setup" | "focus" | "break" | "done";

/** Focus score: starts at 100, loses 8 for each time the student left the page and 1 for every 15 s away. */
const scoreOf = (distractions: number, awaySeconds: number) =>
  Math.max(0, Math.min(100, 100 - distractions * 8 - Math.floor(awaySeconds / 15)));

export default function FocusPage() {
  const { t, fmt, locale } = useI18n();
  const pct = (n: number) => (locale === "ar" ? `${n}٪` : `${n}%`);
  const mt = useM().focus;
  const [ios, setIos] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setIos(isIOS()), []);
  const subjects = useCol<Subject>("subjects").items;
  const [subjectId, setSubjectId] = useState("");
  const [length, setLength] = useState(25);
  const [breakLen, setBreakLen] = useState(5);
  const [phase, setPhase] = useState<Phase>("setup");
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [distractions, setDistractions] = useState(0);
  const [awaySeconds, setAwaySeconds] = useState(0);
  const [back, setBack] = useState(false);
  const [result, setResult] = useState<{ minutes: number; score: number; points: number } | null>(null);
  const away = useRef<number | null>(null);
  const startedAt = useRef(0);

  const left = Math.max(0, Math.round((endsAt - now) / 1000));
  const total = (phase === "break" ? breakLen : length) * 60;
  const running = phase === "focus" || phase === "break";

  const exitFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };

  const finishFocus = useCallback(
    async (minutes: number) => {
      const score = scoreOf(distractions, awaySeconds);
      const points = sessionPoints({ minutes, score });
      setResult({ minutes, score, points });
      setPhase("done");
      if (minutes >= 5) celebrate("big");
      if (minutes >= 1) {
        await addItem("sessions", {
          minutes,
          day: todayKey(),
          ...(subjectId ? { subjectId } : {}),
          distractions,
          awaySeconds,
          score,
          hour: new Date().getHours(),
        });
      }
    },
    [distractions, awaySeconds, subjectId],
  );

  // The clock: based on the end time, so it stays right even while the tab sleeps.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || now < endsAt) return;
    void notify(phase === "focus" ? t.fx.breakNow : t.fx.doneTitle, undefined, "/focus");
    /* eslint-disable react-hooks/set-state-in-effect */
    if (phase === "focus") void finishFocus(length);
    else {
      setPhase("setup");
      exitFullscreen();
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [now, endsAt, running, phase, length, finishFocus, t]);

  // Resume a session that was running before the screen turned off or the page reloaded.
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("focusSession") ?? "null") as {
        phase: "focus" | "break"; endsAt: number; length: number; breakLen: number; subjectId: string;
        distractions: number; awaySeconds: number; startedAt: number;
      } | null;
      if (!s || (s.phase !== "focus" && s.phase !== "break")) return;
      startedAt.current = s.startedAt;
      /* eslint-disable react-hooks/set-state-in-effect */
      setLength(s.length);
      setBreakLen(s.breakLen);
      setSubjectId(s.subjectId);
      setDistractions(s.distractions);
      setAwaySeconds(s.awaySeconds);
      setEndsAt(s.endsAt);
      setNow(Date.now());
      setPhase(s.phase);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {}
  }, []);

  // Keep a running session in this browser, so it carries on after the screen turns off or the page reloads.
  useEffect(() => {
    if (!running) return localStorage.removeItem("focusSession");
    localStorage.setItem("focusSession", JSON.stringify({ phase, endsAt, length, breakLen, subjectId, distractions, awaySeconds, startedAt: startedAt.current }));
  }, [running, phase, endsAt, length, breakLen, subjectId, distractions, awaySeconds]);

  // Catch up at once when the student comes back to the page.
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    document.addEventListener("visibilitychange", tick);
    return () => document.removeEventListener("visibilitychange", tick);
  }, [running]);

  // Keep the phone's screen on while a session runs.
  useEffect(() => (running ? keepAwake() : undefined), [running]);

  // Count each time the student leaves the page during focus, and how long they stay away.
  useEffect(() => {
    if (phase !== "focus") return;
    const leave = () => {
      if (away.current !== null) return;
      away.current = Date.now();
      setDistractions((n) => n + 1);
    };
    const returnBack = () => {
      if (away.current === null) return;
      const secs = Math.round((Date.now() - away.current) / 1000);
      away.current = null;
      setAwaySeconds((n) => n + secs);
      setBack(true);
      window.setTimeout(() => setBack(false), 4000);
    };
    const onVis = () => (document.hidden ? leave() : returnBack());
    window.addEventListener("blur", leave);
    window.addEventListener("focus", returnBack);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", returnBack);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [phase]);

  const start = () => {
    void askNotifications();
    void document.documentElement.requestFullscreen?.().catch(() => {});
    away.current = null;
    setDistractions(0);
    setAwaySeconds(0);
    setResult(null);
    startedAt.current = Date.now();
    setNow(Date.now());
    setEndsAt(Date.now() + length * 60 * 1000);
    setPhase("focus");
  };

  const startBreak = () => {
    setNow(Date.now());
    setEndsAt(Date.now() + breakLen * 60 * 1000);
    setPhase("break");
  };

  const end = () => {
    if (phase === "focus") void finishFocus(Math.floor((Date.now() - startedAt.current) / 60000));
    else setPhase("setup");
    exitFullscreen();
  };

  const close = () => {
    setPhase("setup");
    exitFullscreen();
    playAmbient(null);
  };

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const done = total ? 1 - left / total : 0;
  const lines = t.fx.companion;
  const line = phase === "break" ? t.fx.companionBreak : lines[Math.min(lines.length - 1, Math.floor(done * lines.length))];
  const subjectName = subjects.find((s) => s.id === subjectId)?.name;
  // Arabic counts 3 to 10 take the plural: 5 دقائق but 25 دقيقة.
  const mins = (n: number) => fmt(n >= 3 && n <= 10 ? t.fx.minutesFew : t.fx.minutes, { n });

  if (phase === "setup") {
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        <div>
          <h1 className="t-h1">{t.fx.focusTitle}</h1>
          <p className="t-md t-muted mt-1">{t.fx.focusSub}</p>
        </div>
        <div className="card grid gap-6 p-6 md:grid-cols-[1fr_auto]">
          <div className="flex flex-col gap-5">
            <label className="field">
              <span className="field-label">{t.fx.subject}</span>
              <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">{t.fx.noSubject}</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <Choice label={t.fx.length} values={LENGTHS} value={length} onChange={setLength} fmt={(n) => mins(n)} />
            <Choice label={t.fx.breakLen} values={BREAKS} value={breakLen} onChange={setBreakLen} fmt={(n) => mins(n)} />
            <AmbientPicker />
            <button className="btn btn-primary btn-lg" onClick={start}>
              <Icon name="clock" size={20} />
              {t.fx.startFocus}
            </button>
            <p className="t-xs t-muted">{ios ? mt.iosTip : t.fx.fullscreenNote} {mt.awake}</p>
          </div>
          <div className="hidden items-center justify-center md:flex">
            <StudyBuddy mode="idle" size={240} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="focus-screen fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 overflow-y-auto bg-bg text-text">
      {phase === "done" && result ? (
        <div className="card flex w-full max-w-md flex-col items-center gap-4 p-8 text-center">
          <div className="state-icon bg-success-bg text-success"><Icon name="success" size={30} /></div>
          <h2 className="t-h2">{t.fx.doneTitle}</h2>
          <div className="grid w-full grid-cols-3 gap-3">
            <Stat label={t.fx.score} value={pct(result.score)} />
            <Stat label={t.fx.leftPage} value={String(distractions)} />
            <Stat label={t.fx.points} value={fmt(t.fx.pointsEarned, { n: result.points })} />
          </div>
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <button className="btn btn-primary flex-1" onClick={startBreak}>{t.fx.breakLen} · {mins(breakLen)}</button>
            <button className="btn btn-ghost flex-1" onClick={start}>{t.fx.again}</button>
          </div>
          <button className="btn btn-text" onClick={close}>{t.fx.close}</button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 t-sm t-muted">
            {subjectName && <span className="badge badge-primary">{subjectName}</span>}
            <span>{phase === "break" ? t.breakTime : t.focus}</span>
          </div>
          <StudyBuddy mode={phase === "break" ? "break" : "focus"} size={200} />
          <p className="t-lg font-semibold" aria-live="polite">{back ? t.fx.welcomeBack : line}</p>
          <div className="relative grid size-64 place-items-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r="46" fill="none" stroke="var(--border)" strokeWidth="3" />
              <circle
                cx="50" cy="50" r="46" fill="none"
                stroke={phase === "break" ? "var(--success)" : "var(--primary)"}
                strokeWidth="3" strokeLinecap="round"
                strokeDasharray={289} strokeDashoffset={289 * (1 - done)}
                style={{ transition: "stroke-dashoffset 0.3s linear" }}
              />
            </svg>
            <span dir="ltr" className="t-display tabular-nums" style={{ fontSize: 64, lineHeight: 1 }}>{mm}:{ss}</span>
          </div>
          {phase === "focus" && (
            <div className="flex gap-6 t-sm">
              <span><span className="t-muted">{t.fx.leftPage}: </span><strong>{distractions}</strong></span>
              <span><span className="t-muted">{t.fx.score}: </span><strong>{pct(scoreOf(distractions, awaySeconds))}</strong></span>
            </div>
          )}
          <div className="w-full max-w-md"><AmbientPicker compact /></div>
          <button className="btn btn-ghost" onClick={end}><Icon name="x" size={18} />{t.fx.endEarly}</button>
        </>
      )}
    </div>
  );
}

function Choice({ label, values, value, onChange, fmt }: { label: string; values: number[]; value: number; onChange: (n: number) => void; fmt: (n: number) => string }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="tabs self-start" role="radiogroup" aria-label={label}>
        {values.map((v) => (
          <button key={v} className="tab" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>{fmt(v)}</button>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-md)] bg-surface-2 p-3">
      <div className="t-h3">{value}</div>
      <div className="t-xs t-muted">{label}</div>
    </div>
  );
}
