"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCol, type Lecture, type Subject, type Task } from "@/lib/data";
import { dayKey, termSettings, termWeek, type Card } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";
import { Icon } from "@/components/Icon";
import { getPref } from "@/lib/prefs";

/* Reminders while the site is open: a lecture about to start, what is due today, and cards to review.
   They show as a phone/computer notification when the student allowed it, and always as a note on the page.
   For reminders while the site is closed, the calendar page exports everything to the phone's calendar. */

const LEAD_MIN = 15;

export function lecturesOn(lectures: Lecture[], day: string) {
  const d = new Date(`${day}T12:00:00`);
  const wk = termWeek(termSettings.get().start, day);
  return lectures.filter(
    (l) => l.day === d.getDay() && (!l.weeks || l.weeks === "all" || (l.weeks === "odd" ? wk % 2 === 1 : wk % 2 === 0)),
  );
}

export function Reminders() {
  const x = useX();
  const lectures = useCol<Lecture>("lectures").items;
  const subjects = useCol<Subject>("subjects").items;
  const tasks = useCol<Task>("tasks").items;
  const cards = useCol<Card>("cards").items;
  const [toast, setToast] = useState<{ text: string; href: string } | null>(null);

  useEffect(() => {
    if (getPref("remindersOff", false)) return;
    const seen = new Set<string>(JSON.parse(localStorage.getItem("reminded") ?? "[]") as string[]);
    const notify = (key: string, text: string, href: string) => {
      if (seen.has(key)) return;
      seen.add(key);
      localStorage.setItem("reminded", JSON.stringify([...seen].slice(-200)));
      setToast({ text, href });
      if ("Notification" in window && Notification.permission === "granted") new Notification(x.appTitle, { body: text, icon: "/icon-192.png" });
    };
    const check = () => {
      const now = new Date();
      const today = dayKey(now);
      const mins = now.getHours() * 60 + now.getMinutes();
      for (const l of lecturesOn(lectures, today)) {
        const [h, m] = l.start.split(":").map(Number);
        const left = h! * 60 + m! - mins;
        if (left > 0 && left <= LEAD_MIN) {
          const name = subjects.find((s) => s.id === l.subjectId)?.name ?? "";
          notify(`lec-${today}-${l.id}`, x.remind.lecture.replace("{name}", name).replace("{min}", String(left)) + (l.room ? ` · ${l.room}` : ""), "/schedule");
        }
      }
      const dueToday = tasks.filter((t) => !t.done && t.due === today);
      const exams = dueToday.filter((t) => t.kind === "exam");
      if (exams.length) notify(`exam-${today}`, x.remind.examToday.replace("{name}", exams.map((e) => e.title).join("، ")), "/tasks");
      else if (dueToday.length) notify(`tasks-${today}`, x.remind.tasksToday.replace("{n}", String(dueToday.length)), "/tasks");
      const due = cards.filter((c) => c.due <= today).length;
      if (due >= 5 && now.getHours() >= 16) notify(`cards-${today}`, x.remind.cards.replace("{n}", String(due)), "/review");
    };
    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [lectures, subjects, tasks, cards, x]);

  if (!toast) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-4 z-50 mx-auto flex max-w-md md:inset-x-auto md:bottom-6 md:end-6 md:top-auto md:w-96 items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-lg">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-acc-soft text-acc">
        <Icon name="bell" size={18} />
      </span>
      <Link href={toast.href} className="flex-1 text-sm font-medium" onClick={() => setToast(null)}>
        {toast.text}
      </Link>
      <button className="text-mute" onClick={() => setToast(null)} aria-label={x.close}>
        <Icon name="x" size={16} />
      </button>
    </div>
  );
}
