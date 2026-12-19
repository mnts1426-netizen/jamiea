"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth, useI18n } from "@/components/Providers";
import { Pomodoro } from "@/components/Pomodoro";
import { Icon, type IconName } from "@/components/Icon";
import { CategoryChip } from "@/components/CategoryChip";
import { Onboarding } from "@/components/Onboarding";
import { GettingStarted } from "@/components/GettingStarted";
import { dayKey, todayKey, updateItem, useCol, type FileItem, type Lecture, type Session, type Subject, type Task } from "@/lib/data";
import { progress } from "@/lib/points";
import { UsageCard } from "@/components/UsageMeters";
import { RecoveryReminder } from "@/components/TrustGate";
import { dualShort, fromKey, gregorianLong, hijriLong } from "@/lib/dates";
import { useJoy } from "@/lib/dictionary-joy";
import { celebrate } from "@/lib/celebrate";
import { CountUp } from "@/components/CountUp";
import { NextStep } from "@/components/NextStep";
import { StudyPlant, plantOf } from "@/components/StudyPlant";
import { WeekRecap } from "@/components/WeekRecap";

const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export default function Dashboard() {
  const { t, fmt, locale } = useI18n();
  const { user, profile } = useAuth();
  const H = t.home;
  const subjectsCol = useCol<Subject>("subjects");
  const subjects = subjectsCol.items;
  const lectures = useCol<Lecture>("lectures").items;
  const tasksCol = useCol<Task>("tasks");
  const tasks = tasksCol.items;
  const filesCol = useCol<FileItem>("files");
  const files = filesCol.items;
  const sessionsCol = useCol<Session>("sessions");
  const sessions = sessionsCol.items;
  const subjectsReady = subjectsCol.ready;
  const J = useJoy();
  const subjectName = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";

  const [now] = useState(() => new Date());
  const name = (profile?.name || user?.displayName || "").split(" ")[0];
  const p = progress(sessions, tasks);

  const next = useMemo(() => {
    const mins = now.getHours() * 60 + now.getMinutes();
    return lectures
      .filter((l) => l.day === now.getDay() && minutesOf(l.end) > mins)
      .sort((a, b) => minutesOf(a.start) - minutesOf(b.start))[0];
  }, [lectures, now]);

  const exam = useMemo(() => {
    const today = todayKey();
    return tasks.filter((x) => x.kind === "exam" && !x.done && x.due && x.due >= today).sort((a, b) => a.due!.localeCompare(b.due!))[0];
  }, [tasks]);
  const examDays = exam?.due ? Math.round((fromKey(exam.due).getTime() - fromKey(todayKey()).getTime()) / 864e5) : 0;

  // One kind line under the greeting: an exam that is close, a welcome back, or a word for the time of day.
  const line = useMemo(() => {
    const g = J.greet;
    const away = plantOf(sessions, now).away;
    const examName = exam ? subjectName(exam.subjectId) || exam.title : "";
    if (exam && examDays === 0) return fmt(g.examToday, { exam: examName });
    if (exam && examDays === 1) return fmt(g.examTomorrow, { exam: examName });
    if (sessions.length && away >= 2) return g.back;
    if (exam && examDays <= 7) return fmt(g.examSoon, { n: examDays, exam: examName });
    if (p.streak >= 3) return fmt(g.streak, { n: p.streak });
    const h = now.getHours();
    return h < 4 || h >= 23 ? g.late : h < 12 ? g.morning : h < 17 ? g.noon : g.evening;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [J, sessions, exam, examDays, p.streak, now, fmt]);

  // A badge earned since the student last saw this page gets its own moment.
  const [newBadge, setNewBadge] = useState("");
  useEffect(() => {
    if (!sessionsCol.ready || !tasksCol.ready || !user) return;
    const key = `badgesSeen:${user.uid}`;
    const got = (Object.keys(p.earned) as (keyof typeof p.earned)[]).filter((k) => p.earned[k]);
    const seenRaw = localStorage.getItem(key);
    const seen: string[] = seenRaw === null ? got : JSON.parse(seenRaw); // first visit on this device: nothing to announce
    const fresh = got.find((k) => !seen.includes(k));
    if (!fresh) return localStorage.setItem(key, JSON.stringify(got));
    // A short pause so the page has settled before the moment plays.
    const id = window.setTimeout(() => {
      localStorage.setItem(key, JSON.stringify(got));
      setNewBadge(t.fx.badge[fresh][0]);
      celebrate("big");
    }, 500);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionsCol.ready, tasksCol.ready, user, sessions.length, tasks]);

  const openTasks = tasks.filter((x) => x.kind === "task").sort((a, b) => Number(a.done) - Number(b.done)).slice(0, 5);

  const week = useMemo(() => {
    return [...Array(7)].map((_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      const key = dayKey(d);
      return {
        key,
        label: d.toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US", { weekday: "narrow" }),
        h: sessions.filter((s) => s.day === key).reduce((a, s) => a + s.minutes, 0) / 60,
      };
    });
  }, [sessions, now, locale]);
  const weekTotal = week.reduce((a, d) => a + d.h, 0);
  const maxH = Math.max(1, ...week.map((d) => d.h));

  const QUICK: { href: string; icon: IconName; label: string }[] = [
    { href: "/focus", icon: "clock", label: H.focus },
    { href: "/feynman", icon: "edit", label: H.feynman },
    { href: "/subjects", icon: "check", label: H.quiz },
    { href: "/progress", icon: "star", label: H.progress },
    { href: "/appearance", icon: "palette", label: H.look },
    { href: "/account", icon: "user", label: H.account },
  ];

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <Onboarding />
      <RecoveryReminder />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="t-h1">
            {now.getHours() < 12 ? t.greetingMorning : t.greetingEvening}
            {name ? `${locale === "ar" ? "،" : ","} ${name}` : ""}
          </h1>
          <p className="t-md mt-1">{line}</p>
          <p className="t-xs t-muted mt-0.5">
            {gregorianLong(now, locale)} <span aria-hidden>·</span> {hijriLong(now, locale)}
          </p>
        </div>
        <Link href="/progress" className="flex flex-wrap items-center gap-2">
          <span className="badge badge-primary"><Icon name="star" size={14} />{fmt(H.points, { n: p.points })}</span>
          <span className={`badge ${p.streak > 0 ? "badge-warning" : "badge-neutral"}`}><Icon name="flame" size={14} />{p.streak > 0 ? fmt(H.streak, { n: p.streak }) : H.noStreak}</span>
        </Link>
      </div>

      {newBadge && (
        <div className="alert alert-success pop-in" role="status">
          <Icon name="award" />
          <span className="flex-1">{fmt(J.badge.new, { name: newBadge })}</span>
          <Link href="/progress" className="link t-sm">{H.progress}</Link>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {subjectsReady && filesCol.ready && <NextStep tasks={tasks} subjects={subjects} files={files} />}
        <WeekRecap sessions={sessions} subjects={subjects} />
      </div>

      <GettingStarted />

      <section className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="card flex min-h-56 flex-col gap-4 !border-0 !bg-primary p-6 text-on-primary md:col-span-2">
          <span className="t-sm opacity-90">{t.nextLecture}</span>
          {next ? (
            <>
              <strong className="t-h1">{subjectName(next.subjectId)}</strong>
              <div className="t-sm flex flex-wrap gap-2">
                <span dir="ltr" className="rounded-full bg-[color-mix(in_srgb,var(--on-primary)_15%,transparent)] px-3 py-1.5">{next.start} – {next.end}</span>
                {next.room && <span className="rounded-full bg-[color-mix(in_srgb,var(--on-primary)_15%,transparent)] px-3 py-1.5">{next.room}</span>}
              </div>
              <Link href={`/subjects/${next.subjectId}`} className="btn land-cta-btn mt-auto self-start">{t.openSubject}</Link>
            </>
          ) : (
            <>
              <strong className="t-h2">{t.noLecture}</strong>
              <Link href="/schedule" className="btn land-cta-btn mt-auto self-start">{t.addSchedule}</Link>
            </>
          )}
        </div>

        <Pomodoro />

        <div className="card flex flex-col gap-2 p-6">
          <span className="t-sm flex items-center gap-2 font-semibold"><Icon name="calendar" size={18} className="text-warning" />{t.nextExam}</span>
          {exam ? (
            <>
              <strong className="text-6xl leading-none tabular-nums text-warning"><CountUp value={examDays} /></strong>
              <span className="t-sm t-muted">{examDays === 0 ? t.today : t.daysLeft}</span>
              <span className="t-sm mt-auto font-medium">
                {exam.title}
                {exam.subjectId ? ` · ${subjectName(exam.subjectId)}` : ""}
              </span>
              <span className="t-xs t-muted">{dualShort(fromKey(exam.due!), locale)}</span>
              {examDays <= 2 && <Link href="/calm" className="link t-sm">{J.calm.link}</Link>}
            </>
          ) : (
            <Link href="/tasks" className="link t-sm mt-auto">{t.noExam}</Link>
          )}
        </div>
      </section>

      {/* Quick actions: every study tool one tap away, on phones too */}
      <section className="flex flex-col gap-3" aria-labelledby="quick-h">
        <h2 id="quick-h" className="t-h3">{H.quick}</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {QUICK.map((q) => (
            <Link key={q.href} href={q.href} className="card lift flex flex-col items-center gap-2 p-4 text-center">
              <span className="grid size-11 place-items-center rounded-md bg-primary-soft text-primary"><Icon name={q.icon} size={22} /></span>
              <span className="t-sm font-medium">{q.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="card flex flex-col gap-3 p-6">
          <div className="flex items-center justify-between">
            <h2 className="t-md font-semibold">{t.todayTasks}</h2>
            <span className="t-xs t-muted">{fmt(t.doneOf, { d: openTasks.filter((x) => x.done).length, t: openTasks.length })}</span>
          </div>
          {!tasksCol.ready ? (
            <><div className="skeleton h-12" /><div className="skeleton h-12" /></>
          ) : openTasks.length === 0 ? (
            <Link href="/tasks" className="link t-sm">{t.noTasks}</Link>
          ) : (
            openTasks.map((task) => (
              <button
                key={task.id}
                onClick={() => {
                  void updateItem("tasks", task.id, { done: !task.done });
                  if (!task.done) celebrate("small");
                }}
                className="flex min-h-12 items-center gap-3 rounded-md border border-border px-3 text-start t-sm hover:bg-surface-2"
              >
                <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-sm ${task.done ? "bg-success text-on-primary" : "border-2 border-border"}`}>
                  {task.done && <Icon name="done" size={14} />}
                </span>
                <span className={`flex-1 ${task.done ? "t-muted line-through" : ""}`}>{task.title}</span>
                {task.due && <span className="t-xs t-muted">{dualShort(fromKey(task.due), locale)}</span>}
              </button>
            ))
          )}
        </div>

        <div className="card flex flex-col gap-3 p-6">
          <div className="flex items-center justify-between">
            <h2 className="t-md font-semibold">{t.recentFiles}</h2>
            <Link href="/subjects" className="link t-sm">{t.viewAll}</Link>
          </div>
          {!filesCol.ready ? (
            <><div className="skeleton h-10" /><div className="skeleton h-10" /></>
          ) : files.length === 0 ? (
            <p className="t-sm t-muted">{t.noFiles}</p>
          ) : (
            files.slice(0, 4).map((f) => (
              <Link key={f.id} href={`/subjects/${f.subjectId}`} className="flex items-center gap-3 rounded-md p-1 hover:bg-surface-2">
                <div className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-2 t-muted"><Icon name="file" /></div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="t-sm truncate font-semibold">{f.name}</span>
                  <span className="t-xs t-muted">{subjectName(f.subjectId)}</span>
                </div>
                <CategoryChip category={f.category} />
              </Link>
            ))
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="card flex flex-col gap-4 p-6 md:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="t-md font-semibold">{t.studyWeek}</h2>
            <span className="t-h2 tabular-nums text-success"><CountUp value={weekTotal} decimals={1} /> <span className="t-sm">{t.hours}</span></span>
          </div>
          <div className="flex h-32 items-end gap-3">
            {week.map((d, i) => (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                <div
                  className={`w-full max-w-12 rounded-sm ${i === 6 ? "bg-primary" : "bg-primary-soft"}`}
                  style={{ height: `${Math.max(6, (d.h / maxH) * 100)}px` }}
                  title={d.h.toFixed(1)}
                />
                <span className="t-xs t-muted">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        <StudyPlant sessions={sessions} ready={sessionsCol.ready} />
        <UsageCard />
      </section>
    </div>
  );
}
