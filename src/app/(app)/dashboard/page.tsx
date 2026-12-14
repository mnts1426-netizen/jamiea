"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth, useI18n } from "@/components/Providers";
import { Pomodoro } from "@/components/Pomodoro";
import { Icon } from "@/components/Icon";
import { CategoryChip } from "@/components/CategoryChip";
import { updateItem, useCol, type FileItem, type Lecture, type Session, type Subject, type Task } from "@/lib/data";

const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export default function Dashboard() {
  const { t, fmt, locale } = useI18n();
  const { user, profile } = useAuth();
  const subjects = useCol<Subject>("subjects").items;
  const lectures = useCol<Lecture>("lectures").items;
  const tasks = useCol<Task>("tasks").items;
  const files = useCol<FileItem>("files").items;
  const sessions = useCol<Session>("sessions").items;
  const subjectName = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";

  const [now] = useState(() => new Date());
  const name = (profile?.name || user?.displayName || "").split(" ")[0];

  const next = useMemo(() => {
    const mins = now.getHours() * 60 + now.getMinutes();
    return lectures
      .filter((l) => l.day === now.getDay() && minutesOf(l.end) > mins)
      .sort((a, b) => minutesOf(a.start) - minutesOf(b.start))[0];
  }, [lectures, now]);

  const exam = useMemo(() => {
    const today = now.toISOString().slice(0, 10);
    return tasks.filter((x) => x.kind === "exam" && !x.done && x.due && x.due >= today).sort((a, b) => a.due!.localeCompare(b.due!))[0];
  }, [tasks, now]);
  const examDays = exam?.due ? Math.ceil((Date.parse(exam.due) - Date.parse(now.toISOString().slice(0, 10))) / 864e5) : 0;

  const openTasks = tasks.filter((x) => x.kind === "task").sort((a, b) => Number(a.done) - Number(b.done)).slice(0, 5);

  const week = useMemo(() => {
    const days = [...Array(7)].map((_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().slice(0, 10);
    });
    return days.map((d) => ({
      d,
      label: new Date(d).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US", { weekday: "narrow" }),
      h: sessions.filter((s) => s.day === d).reduce((a, s) => a + s.minutes, 0) / 60,
    }));
  }, [sessions, now, locale]);
  const weekTotal = week.reduce((a, d) => a + d.h, 0);
  const maxH = Math.max(1, ...week.map((d) => d.h));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">
          {now.getHours() < 12 ? t.greetingMorning : t.greetingEvening}
          {name ? `، ${name}` : ""}
        </h1>
      </div>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="card card-hover flex flex-col gap-4 !border-0 !bg-acc p-6 text-acc-ink md:col-span-2">
          <span className="text-sm opacity-85">{t.nextLecture}</span>
          {next ? (
            <>
              <strong className="text-3xl">{subjectName(next.subjectId)}</strong>
              <div className="flex flex-wrap gap-2 text-sm">
                <span dir="ltr" className="rounded-full bg-white/15 px-3 py-1.5">
                  {next.start} – {next.end}
                </span>
                {next.room && <span className="rounded-full bg-white/15 px-3 py-1.5">{next.room}</span>}
              </div>
              <Link href={`/subjects/${next.subjectId}`} className="btn mt-auto self-start bg-white text-[#3730A3]">
                {t.openSubject}
              </Link>
            </>
          ) : (
            <>
              <strong className="text-2xl">{t.noLecture}</strong>
              <Link href="/schedule" className="btn mt-auto self-start bg-white text-[#3730A3]">
                {t.addSchedule}
              </Link>
            </>
          )}
        </div>

        <Pomodoro />

        <div className="card card-hover flex flex-col gap-2 !border-0 !bg-warm-soft p-6 text-warm">
          <span className="text-sm font-semibold">{t.nextExam}</span>
          {exam ? (
            <>
              <strong className="text-6xl leading-none">{examDays}</strong>
              <span className="text-sm">{examDays === 0 ? t.today : t.daysLeft}</span>
              <span className="mt-auto text-sm text-ink">
                {exam.title}
                {exam.subjectId ? ` · ${subjectName(exam.subjectId)}` : ""}
              </span>
            </>
          ) : (
            <Link href="/tasks" className="mt-auto text-sm font-semibold underline">
              {t.noExam}
            </Link>
          )}
        </div>

        <div className="card flex flex-col gap-3 p-6 md:col-span-2">
          <div className="flex items-center justify-between">
            <strong>{t.todayTasks}</strong>
            <span className="text-xs text-mute">
              {fmt(t.doneOf, { d: openTasks.filter((x) => x.done).length, t: openTasks.length })}
            </span>
          </div>
          {openTasks.length === 0 && (
            <Link href="/tasks" className="text-sm text-acc">
              {t.noTasks}
            </Link>
          )}
          {openTasks.map((task) => (
            <button
              key={task.id}
              onClick={() => updateItem("tasks", task.id, { done: !task.done })}
              className="flex min-h-12 items-center gap-3 rounded-2xl border border-line px-3 text-start text-sm"
            >
              <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-md ${task.done ? "bg-ok text-white" : "border-2 border-line"}`}>
                {task.done && <Icon name="done" size={14} />}
              </span>
              <span className={`flex-1 ${task.done ? "text-mute line-through" : ""}`}>{task.title}</span>
              {task.due && <span className="text-xs text-mute">{task.due}</span>}
            </button>
          ))}
        </div>

        <div className="card flex flex-col gap-3 p-6 md:col-span-2">
          <div className="flex items-center justify-between">
            <strong>{t.recentFiles}</strong>
            <Link href="/subjects" className="text-sm font-semibold text-acc">
              {t.viewAll}
            </Link>
          </div>
          {files.length === 0 && <p className="text-sm text-mute">{t.noFiles}</p>}
          {files.slice(0, 4).map((f) => (
            <Link key={f.id} href={`/subjects/${f.subjectId}`} className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-bg text-mute">
                <Icon name="file" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">{f.name}</span>
                <span className="text-xs text-mute">{subjectName(f.subjectId)}</span>
              </div>
              <CategoryChip category={f.category} />
            </Link>
          ))}
        </div>

        <div className="card flex flex-col gap-4 p-6 md:col-span-2 xl:col-span-4">
          <div className="flex items-baseline justify-between">
            <strong>{t.studyWeek}</strong>
            <span className="text-2xl font-bold text-ok">
              {weekTotal.toFixed(1)} {t.hours}
            </span>
          </div>
          <div className="flex h-32 items-end gap-3">
            {week.map((d, i) => (
              <div key={d.d} className="flex flex-1 flex-col items-center gap-1.5">
                <div
                  className={`w-full max-w-12 rounded-lg ${i === 6 ? "bg-acc" : "bg-acc-soft"}`}
                  style={{ height: `${Math.max(6, (d.h / maxH) * 100)}px` }}
                  title={`${d.h.toFixed(1)}`}
                />
                <span className="text-xs text-mute">{d.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
