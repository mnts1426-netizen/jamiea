"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Bar } from "@/components/ui";
import { useCol, type FileItem, type Lecture, type Subject } from "@/lib/data";
import type { Card } from "@/lib/study";
import { useMyGroups } from "@/lib/groups";
import { useX } from "@/lib/dictionary-extra";

type InstallEvent = Event & { prompt: () => Promise<void> };

/** First steps for a new student, ticked off as they happen. Hides itself once done or dismissed. */
export function GettingStarted() {
  const x = useX();
  const subjects = useCol<Subject>("subjects").items;
  const lectures = useCol<Lecture>("lectures").items;
  const files = useCol<FileItem>("files").items;
  const cards = useCol<Card>("cards").items;
  const groups = useMyGroups();
  const [hidden, setHidden] = useState(true);
  const [notif, setNotif] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setHidden(localStorage.getItem("startDone") === "1");
    setNotif("Notification" in window && Notification.permission === "granted");
    setInstalled(matchMedia("(display-mode: standalone)").matches);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const steps = [
    { done: subjects.length > 0, label: x.start.subjects, href: "/subjects" },
    { done: lectures.length > 0, label: x.start.schedule, href: "/schedule" },
    { done: files.length > 0, label: x.start.file, href: subjects[0] ? `/subjects/${subjects[0].id}` : "/subjects" },
    { done: cards.length > 0, label: x.start.cards, href: subjects[0] ? `/subjects/${subjects[0].id}` : "/subjects" },
    { done: notif, label: x.start.notif, href: "/calendar" },
    { done: groups.length > 0, label: x.start.group, href: "/groups" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (hidden || doneCount === steps.length) return null;

  return (
    <section className="card flex flex-col gap-4 p-5" aria-label={x.start.title}>
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-acc-soft text-acc">
          <Icon name="star" size={20} />
        </span>
        <div className="flex flex-1 flex-col">
          <strong>{x.start.title}</strong>
          <span className="t-xs text-mute">{x.start.progress.replace("{d}", String(doneCount)).replace("{t}", String(steps.length))}</span>
        </div>
        <button
          className="text-mute"
          aria-label={x.close}
          onClick={() => {
            localStorage.setItem("startDone", "1");
            setHidden(true);
          }}
        >
          <Icon name="x" size={18} />
        </button>
      </div>
      <Bar value={doneCount} max={steps.length} tone="ok" />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s) => (
          <Link key={s.label} href={s.href} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 text-sm ${s.done ? "border-ok bg-ok-soft text-ok" : "border-line hover:border-acc"}`}>
            <span className={`flex size-5 shrink-0 items-center justify-center rounded-full ${s.done ? "bg-ok text-white" : "border-2 border-line"}`}>
              {s.done && <Icon name="done" size={12} />}
            </span>
            <span className={s.done ? "line-through" : ""}>{s.label}</span>
          </Link>
        ))}
      </div>
      {!installed && install && (
        <button className="btn btn-soft self-start" onClick={() => install.prompt()}>
          <Icon name="phone" size={16} /> {x.start.install}
        </button>
      )}
    </section>
  );
}
