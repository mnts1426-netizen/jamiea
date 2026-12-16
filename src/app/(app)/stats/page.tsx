"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon, type IconName } from "@/components/Icon";
import { Bar, PageHeader, Section, Stat } from "@/components/ui";
import { useCol, type FileItem, type Session, type Subject, type Task } from "@/lib/data";
import { addDays, dayKey, type Attempt, type Card, type Note } from "@/lib/study";
import { useActivity } from "@/lib/activity";
import { useX } from "@/lib/dictionary-extra";

export default function StatsPage() {
  const x = useX();
  const { t, locale } = useI18n();
  const sessions = useCol<Session>("sessions").items;
  const subjects = useCol<Subject>("subjects").items;
  const attempts = useCol<Attempt>("attempts").items;
  const files = useCol<FileItem>("files").items;
  const notes = useCol<Note>("notes").items;
  const cards = useCol<Card>("cards").items;
  const tasks = useCol<Task>("tasks").items;
  const activity = useActivity(60);
  const today = dayKey();
  const [goals, setGoals] = useState({ minutes: 60, cards: 20 });

  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem("goals") ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (g) setGoals(g);
    } catch {}
  }, []);
  const saveGoals = (g: typeof goals) => {
    setGoals(g);
    localStorage.setItem("goals", JSON.stringify(g));
  };

  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const minutesOn = (d: string) => sessions.filter((s) => s.day === d).reduce((n, s) => n + s.minutes, 0);
  const act = (d: string) => activity.find((a) => a.id === d);
  const weekMin = week.reduce((n, d) => n + minutesOn(d), 0);
  const lastWeekMin = week.map((d) => addDays(d, -7)).reduce((n, d) => n + minutesOn(d), 0);
  const weekCards = week.reduce((n, d) => n + (act(d)?.cards ?? 0), 0);
  const weekAttempts = attempts.filter((a) => a.day >= week[0]!);
  const avg = weekAttempts.length ? Math.round((weekAttempts.reduce((n, a) => n + a.score / a.total, 0) / weekAttempts.length) * 100) : null;
  const maxDay = Math.max(30, ...week.map(minutesOn));
  const todayMin = minutesOn(today);
  const todayCards = act(today)?.cards ?? 0;

  const bySubject = subjects
    .map((s) => ({ s, min: sessions.filter((x) => x.subjectId === s.id && x.day >= week[0]!).reduce((n, x) => n + x.minutes, 0) }))
    .sort((a, b) => b.min - a.min);
  const untagged = sessions.filter((x) => !x.subjectId && x.day >= week[0]!).reduce((n, x) => n + x.minutes, 0);

  // Days in a row with any study (minutes, cards or quizzes), counting back from today or yesterday.
  const studied = (d: string) => minutesOn(d) > 0 || (act(d)?.cards ?? 0) > 0 || (act(d)?.quizzes ?? 0) > 0;
  let streak = 0;
  for (let d = studied(today) ? today : addDays(today, -1); studied(d); d = addDays(d, -1)) streak++;

  const totalMin = sessions.reduce((n, s) => n + s.minutes, 0);
  const totalCards = activity.reduce((n, a) => n + (a.cards ?? 0), 0);
  const badges: { icon: IconName; title: string; sub: string; got: boolean }[] = [
    { icon: "upload", title: x.badges.firstFile, sub: x.badges.firstFileSub, got: files.length >= 1 },
    { icon: "library", title: x.badges.library, sub: x.badges.librarySub, got: files.length >= 20 },
    { icon: "note", title: x.badges.writer, sub: x.badges.writerSub, got: notes.length >= 10 },
    { icon: "cards", title: x.badges.cards, sub: x.badges.cardsSub, got: totalCards >= 100 },
    { icon: "clock", title: x.badges.hours, sub: x.badges.hoursSub, got: totalMin >= 600 },
    { icon: "flame", title: x.badges.streak, sub: x.badges.streakSub, got: streak >= 7 },
    { icon: "star", title: x.badges.ace, sub: x.badges.aceSub, got: attempts.some((a) => a.total >= 10 && a.score / a.total >= 0.9) },
    { icon: "timer", title: x.badges.mock, sub: x.badges.mockSub, got: attempts.some((a) => a.mock) },
    { icon: "check", title: x.badges.tasks, sub: x.badges.tasksSub, got: tasks.filter((k) => k.done).length >= 25 },
    { icon: "success", title: x.badges.mastery, sub: x.badges.masterySub, got: cards.filter((c) => c.interval >= 21).length >= 50 },
  ];
  const dayName = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-GB", { weekday: "short" });
  const diff = weekMin - lastWeekMin;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={x.nav.stats} sub={x.stats.sub} icon="trend" />

      <Section title={x.stats.weekly} icon="chart">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label={x.stats.studyTime}
            value={`${(weekMin / 60).toFixed(1)} ${t.hours}`}
            hint={lastWeekMin || weekMin ? (diff >= 0 ? x.stats.up : x.stats.down).replace("{n}", String(Math.abs(Math.round(diff)))) : undefined}
            tone={diff >= 0 ? "ok" : "warm"}
          />
          <Stat label={x.stats.cardsReviewed} value={weekCards} />
          <Stat label={x.stats.quizAvg} value={avg === null ? "—" : `${avg}%`} hint={x.stats.quizCount.replace("{n}", String(weekAttempts.length))} tone={avg !== null && avg < 60 ? "bad" : "ok"} />
          <Stat label={x.stats.streak} value={streak} hint={x.stats.days} tone="warm" />
        </div>
        <div className="card flex flex-col gap-3 p-5">
          <strong className="t-sm text-mute">{x.stats.perDay}</strong>
          <div className="flex h-44 items-end gap-2">
            {week.map((d) => {
              const m = minutesOn(d);
              return (
                <div key={d} className="flex flex-1 flex-col items-center gap-1">
                  <span className="t-xs text-mute">{m ? Math.round(m) : ""}</span>
                  <div className={`w-full max-w-10 rounded-t-lg ${d === today ? "bg-acc" : "bg-acc-soft"}`} style={{ height: `${Math.max(4, (m / maxDay) * 120)}px` }} />
                  <span className={`t-xs ${d === today ? "font-bold text-acc" : "text-mute"}`}>{dayName(d)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title={x.stats.bySubject} icon="book">
          <div className="card flex flex-col gap-4 p-5">
            {bySubject.every((b) => !b.min) && !untagged ? (
              <p className="t-sm text-mute">{x.stats.noSessions}</p>
            ) : (
              <>
                {bySubject
                  .filter((b) => b.min > 0)
                  .map(({ s, min }) => (
                    <div key={s.id} className="flex flex-col gap-1.5">
                      <div className="flex justify-between t-sm">
                        <span>{s.name}</span>
                        <span className="text-mute">{Math.round(min)} {x.stats.min}</span>
                      </div>
                      <Bar value={min} max={weekMin} />
                    </div>
                  ))}
                {untagged > 0 && (
                  <div className="flex justify-between t-sm text-mute">
                    <span>{x.stats.untagged}</span>
                    <span>{Math.round(untagged)} {x.stats.min}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </Section>

        <Section title={x.goals.title} icon="target">
          <div className="card flex flex-col gap-5 p-5">
            {(
              [
                ["minutes", x.goals.minutes, todayMin, x.stats.min],
                ["cards", x.goals.cards, todayCards, x.goals.cardsUnit],
              ] as const
            ).map(([k, label, value, unit]) => (
              <div key={k} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2 t-sm">
                  <span className="flex-1">{label}</span>
                  <span className={value >= goals[k] ? "font-bold text-ok" : "text-mute"}>
                    {Math.round(value)} / {goals[k]} {unit}
                  </span>
                  <input
                    className="input !min-h-8 w-20"
                    type="number"
                    min={1}
                    value={goals[k]}
                    onChange={(e) => saveGoals({ ...goals, [k]: Math.max(1, Number(e.target.value)) })}
                    aria-label={label}
                  />
                </div>
                <Bar value={value} max={goals[k]} tone={value >= goals[k] ? "ok" : "acc"} />
              </div>
            ))}
            {todayMin >= goals.minutes && todayCards >= goals.cards && <p className="rounded-xl bg-ok-soft p-3 text-sm text-ok">{x.goals.done}</p>}
          </div>
        </Section>
      </div>

      <Section title={x.badges.title} icon="award" action={<span className="t-sm text-mute">{badges.filter((b) => b.got).length} / {badges.length}</span>}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {badges.map((b) => (
            <div key={b.title} className={`card flex flex-col items-center gap-2 p-4 text-center ${b.got ? "" : "opacity-45 grayscale"}`}>
              <span className={`flex size-12 items-center justify-center rounded-full ${b.got ? "bg-warm-soft text-warm" : "bg-bg text-mute"}`}>
                <Icon name={b.icon} size={22} />
              </span>
              <strong className="text-sm">{b.title}</strong>
              <span className="t-xs text-mute">{b.sub}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
