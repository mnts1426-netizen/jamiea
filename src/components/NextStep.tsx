"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon, type IconName } from "@/components/Icon";
import { useJoy } from "@/lib/dictionary-joy";
import { todayKey, useCol, type FileItem, type Subject, type Task } from "@/lib/data";
import { fromKey } from "@/lib/dates";
import type { Card } from "@/lib/study";

/* "What should I do now?": one button that picks the most useful thing to do next, so the student
   never stalls in front of twenty pages. Ideas come in order of urgency; "another idea" moves down the list. */

type Step = { icon: IconName; title: string; why: string; href: string };

export function NextStep({ tasks, subjects, files }: { tasks: Task[]; subjects: Subject[]; files: FileItem[] }) {
  const J = useJoy().next;
  const { fmt } = useI18n();
  const cards = useCol<Card>("cards").items;
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  const steps = useMemo(() => {
    const today = todayKey();
    const daysTo = (d: string) => Math.round((fromKey(d).getTime() - fromKey(today).getTime()) / 864e5);
    const name = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";
    const list: Step[] = [];
    if (!subjects.length) list.push({ icon: "book", title: J.subject, why: J.subjectWhy, href: "/subjects" });
    else if (!files.length) list.push({ icon: "upload", title: J.upload, why: J.uploadWhy, href: `/subjects/${subjects[0].id}` });
    const exams = tasks.filter((x) => x.kind === "exam" && !x.done && x.due && x.due >= today).sort((a, b) => a.due!.localeCompare(b.due!));
    const soon = exams[0];
    const label = (x: Task) => name(x.subjectId) || x.title;
    if (soon && daysTo(soon.due!) <= 1) list.push({ icon: "heart", title: J.examCalm, why: J.examCalmWhy, href: "/calm" });
    const due = cards.filter((c) => c.due <= today).length;
    if (due > 0) list.push({ icon: "cards", title: fmt(J.cards, { n: due }), why: fmt(J.cardsWhy, { m: Math.max(2, Math.round(due / 3)) }), href: "/review" });
    for (const x of exams.filter((x) => daysTo(x.due!) <= 14).slice(0, 2))
      list.push({ icon: "calendar", title: fmt(J.exam, { exam: label(x) }), why: fmt(J.examWhy, { n: daysTo(x.due!) }), href: x.subjectId ? `/subjects/${x.subjectId}` : "/review" });
    const open = tasks.filter((x) => x.kind === "task" && !x.done && x.due);
    const late = open.filter((x) => x.due! < today).sort((a, b) => a.due!.localeCompare(b.due!))[0];
    if (late) list.push({ icon: "check", title: fmt(J.task, { task: late.title }), why: J.taskWhy, href: "/tasks" });
    const todays = open.find((x) => x.due === today);
    if (todays) list.push({ icon: "check", title: fmt(J.taskToday, { task: todays.title }), why: J.taskTodayWhy, href: "/tasks" });
    list.push({ icon: "target", title: J.focus, why: J.focusWhy, href: "/focus" });
    return list;
  }, [tasks, subjects, files, cards, J, fmt]);

  const step = steps[i % steps.length];
  if (!open)
    return (
      <button className="btn btn-lg btn-primary lift w-full justify-center sm:w-auto" onClick={() => { setI(0); setOpen(true); }}>
        <Icon name="sparkle" size={20} /> {J.button}
      </button>
    );
  return (
    <div className="card pop-in flex flex-col gap-3 border-primary p-5" role="status">
      <span className="t-xs t-muted font-semibold">{J.title}</span>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><Icon name={step.icon} size={22} /></span>
        <div className="flex min-w-0 flex-col gap-1">
          <strong className="t-md">{step.title}</strong>
          <span className="t-sm t-muted">{step.why}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={step.href} className="btn btn-primary">{J.go}</Link>
        {steps.length > 1 && <button className="btn btn-ghost" onClick={() => setI(i + 1)}><Icon name="repeat" size={18} /> {J.another}</button>}
      </div>
    </div>
  );
}
