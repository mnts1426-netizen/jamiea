"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { PageHeader, Section } from "@/components/ui";
import { lecturesOn } from "@/components/Reminders";
import { addItem, removeItem, useCol, type FileItem, type Lecture, type Subject, type Task } from "@/lib/data";
import { addDays, dayKey, daysBetween, download, termSettings, toIcs } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";
import { usePref } from "@/lib/prefs";
import { askNotifications, isIOS, isStandalone } from "@/lib/device";
import { useM } from "@/lib/dictionary-mobile";

export default function CalendarPage() {
  const { t, locale } = useI18n();
  const x = useX();
  const tasks = useCol<Task>("tasks").items;
  const lectures = useCol<Lecture>("lectures").items;
  const subjects = useCol<Subject>("subjects").items;
  const files = useCol<FileItem>("files").items;
  const today = dayKey();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [picked, setPicked] = useState(today);
  const name = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";

  const days = useMemo(() => {
    const first = new Date(`${month}-01T12:00:00`);
    const start = addDays(dayKey(first), -first.getDay());
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [month]);

  const itemsOn = (d: string) => ({
    exams: tasks.filter((k) => k.kind === "exam" && k.due === d),
    tasks: tasks.filter((k) => k.kind !== "exam" && k.due === d),
    lectures: lecturesOn(lectures, d),
  });
  const shift = (n: number) => {
    const d = new Date(`${month}-01T12:00:00`);
    d.setMonth(d.getMonth() + n);
    setMonth(dayKey(d).slice(0, 7));
  };
  const monthTitle = new Date(`${month}-01T12:00:00`).toLocaleDateString(locale === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { month: "long", year: "numeric" });
  const sel = itemsOn(picked);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={x.nav.calendar} sub={x.calendar.sub} icon="calendar" />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <div className="card flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost btn-icon" onClick={() => shift(-1)} aria-label={x.calendar.prev}>
              <Icon name="chevronRight" size={18} className="ltr:rotate-180" />
            </button>
            <strong className="t-h3 flex-1 text-center">{monthTitle}</strong>
            <button className="btn btn-ghost btn-icon" onClick={() => shift(1)} aria-label={x.calendar.next}>
              <Icon name="chevronLeft" size={18} className="ltr:rotate-180" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-mute sm:text-xs">
            {t.days.map((d) => (
              <span key={d} className="truncate">
                {locale === "ar" ? d : d.slice(0, 3)}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const it = itemsOn(d);
              const inMonth = d.startsWith(month);
              return (
                <button
                  key={d}
                  onClick={() => setPicked(d)}
                  className={`flex min-h-16 flex-col items-center gap-1 rounded-xl p-1 text-sm sm:min-h-20 ${
                    d === picked ? "bg-acc-soft ring-2 ring-acc" : "hover:bg-bg"
                  } ${inMonth ? "" : "text-mute [&>span:last-child]:opacity-50"}`}
                >
                  <span className={`flex size-7 items-center justify-center rounded-full ${d === today ? "bg-acc font-bold text-acc-ink" : ""}`}>{Number(d.slice(8))}</span>
                  <span className="flex flex-wrap justify-center gap-0.5">
                    {it.exams.length > 0 && <span className="size-2 rounded-full bg-bad" />}
                    {it.tasks.length > 0 && <span className="size-2 rounded-full bg-warm" />}
                    {it.lectures.length > 0 && <span className="size-2 rounded-full bg-acc" />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 t-xs text-mute">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-bad" /> {x.calendar.exam}</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-warm" /> {x.calendar.task}</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-acc" /> {x.calendar.lecture}</span>
          </div>
        </div>

        <div className="card flex flex-col gap-3 p-5">
          <strong className="t-lg">{new Date(`${picked}T12:00:00`).toLocaleDateString(locale === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { weekday: "long", day: "numeric", month: "long" })}</strong>
          {!sel.exams.length && !sel.tasks.length && !sel.lectures.length && <p className="t-sm text-mute">{x.calendar.free}</p>}
          {sel.exams.map((e) => (
            <div key={e.id} className="rounded-xl bg-bad-soft p-3 text-sm text-bad">
              <strong>{e.title}</strong> {e.time && `· ${e.time}`}
            </div>
          ))}
          {sel.lectures
            .sort((a, b) => a.start.localeCompare(b.start))
            .map((l) => (
              <div key={l.id} className="rounded-xl bg-acc-soft p-3 text-sm text-acc">
                <strong>{name(l.subjectId)}</strong> · <span dir="ltr">{l.start}–{l.end}</span> {l.room && `· ${l.room}`}
              </div>
            ))}
          {sel.tasks.map((k) => (
            <div key={k.id} className={`rounded-xl bg-warm-soft p-3 text-sm text-warm ${k.done ? "line-through opacity-60" : ""}`}>
              {k.title}
            </div>
          ))}
        </div>
      </div>

      <StudyPlan tasks={tasks} files={files} subjects={subjects} />
      <Sync tasks={tasks} lectures={lectures} subjects={subjects} />
    </div>
  );
}

/** Spreads the files of a subject over the days left before its exam, as tasks, with the last day for a full review. */
function StudyPlan({ tasks, files, subjects }: { tasks: Task[]; files: FileItem[]; subjects: Subject[] }) {
  const x = useX();
  const { t } = useI18n();
  const today = dayKey();
  const exams = tasks.filter((k) => k.kind === "exam" && k.due && k.due > today).sort((a, b) => a.due!.localeCompare(b.due!));
  const [examId, setExamId] = useState("");
  const [rest, setRest] = useState<number[]>([5]); // days off: Friday by default
  const [made, setMade] = useState("");
  const exam = exams.find((e) => e.id === examId) ?? exams[0];

  const build = async () => {
    if (!exam?.due) return;
    await Promise.all(tasks.filter((k) => k.planFor === exam.id).map((k) => removeItem("tasks", k.id)));
    const total = daysBetween(today, exam.due);
    const study: string[] = [];
    for (let i = 0; i < total; i++) {
      const d = addDays(today, i);
      if (!rest.includes(new Date(`${d}T12:00:00`).getDay())) study.push(d);
    }
    if (!study.length) return;
    const finalDay = study.pop()!;
    const topics = files.filter((f) => f.subjectId === exam.subjectId).map((f) => f.name.replace(/\.[a-z]+$/i, ""));
    const items = topics.length ? topics : [x.plan.generic];
    const slots = study.length || 1;
    const writes: Promise<unknown>[] = [];
    items.forEach((topic, i) => {
      const d = study.length ? study[Math.floor((i * slots) / items.length)]! : finalDay;
      writes.push(addItem("tasks", { title: `${x.plan.review}: ${topic}`, due: d, done: false, kind: "task", subjectId: exam.subjectId ?? "", priority: "medium", repeat: "none", subtasks: [], planFor: exam.id }));
    });
    writes.push(
      addItem("tasks", {
        title: x.plan.final.replace("{name}", exam.title),
        due: finalDay,
        done: false,
        kind: "task",
        subjectId: exam.subjectId ?? "",
        priority: "high",
        repeat: "none",
        subtasks: [{ title: x.plan.finalMock, done: false }, { title: x.plan.finalCards, done: false }, { title: x.plan.finalWeak, done: false }],
        planFor: exam.id,
      }),
    );
    await Promise.all(writes);
    setMade(exam.id);
  };

  const subjectName = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";
  return (
    <Section title={x.plan.title} icon="target">
      <div className="card flex flex-col gap-4 p-5">
        <p className="t-sm text-mute">{x.plan.sub}</p>
        {exams.length === 0 ? (
          <p className="t-sm">{x.plan.noExams}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <label className="field min-w-60 flex-1">
                <span className="field-label">{x.plan.exam}</span>
                <select className="input" value={exam?.id} onChange={(e) => setExamId(e.target.value)}>
                  {exams.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title} {subjectName(e.subjectId) && `· ${subjectName(e.subjectId)}`} · {e.due}
                    </option>
                  ))}
                </select>
              </label>
              <button className="btn btn-primary" onClick={build}>
                <Icon name="sparkle" size={18} /> {tasks.some((k) => k.planFor === exam?.id) ? x.plan.rebuild : x.plan.build}
              </button>
            </div>
            <fieldset className="flex flex-wrap items-center gap-2">
              <legend className="field-label mb-2">{x.plan.restDays}</legend>
              {t.days.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setRest(rest.includes(i) ? rest.filter((r) => r !== i) : [...rest, i])}
                  className={`rounded-full px-3 py-1.5 text-sm ${rest.includes(i) ? "bg-acc text-acc-ink" : "border border-line"}`}
                >
                  {d}
                </button>
              ))}
            </fieldset>
            {exam?.due && <p className="t-sm text-mute">{x.plan.daysLeft.replace("{n}", String(daysBetween(today, exam.due)))}</p>}
            {made === exam?.id && <p className="rounded-xl bg-ok-soft p-3 text-sm text-ok">{x.plan.done}</p>}
          </>
        )}
      </div>
    </Section>
  );
}

function Sync({ tasks, lectures, subjects }: { tasks: Task[]; lectures: Lecture[]; subjects: Subject[] }) {
  const x = useX();
  const iosNotif = useM().install.iosNotif;
  const [perm, setPerm] = useState<string>("default");
  const [off, setOff] = usePref("remindersOff", false);
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    // On iPhone, notifications exist only once the platform is added to the home screen.
    setPerm(isIOS() && !isStandalone() ? "ios" : "Notification" in window ? Notification.permission : "unsupported");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const exportIcs = () => {
    const term = termSettings.get();
    const name = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";
    const events = [
      ...lectures.map((l) => {
        // The first class on or after the term start, repeating weekly (every two weeks is not
        // supported by every calendar, so alternating lectures are exported weekly with a note).
        let d = term.start;
        while (new Date(`${d}T12:00:00`).getDay() !== l.day) d = addDays(d, 1);
        const title = `${name(l.subjectId)}${l.room ? ` · ${l.room}` : ""}${l.weeks && l.weeks !== "all" ? ` (${x.schedule.w[l.weeks]})` : ""}`;
        return { title, day: d, start: l.start, end: l.end, weeklyUntil: term.end, alertMin: 15 };
      }),
      ...tasks.filter((k) => k.due && !k.done).map((k) => ({ title: `${k.kind === "exam" ? "📝 " : ""}${k.title}`, day: k.due!, start: k.time || undefined, end: k.time || undefined, alertMin: k.kind === "exam" ? 24 * 60 : 60 })),
    ];
    download("jamiea.ics", toIcs(events));
  };

  return (
    <Section title={x.sync.title} icon="bell">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="card flex flex-col gap-3 p-5">
          <strong>{x.sync.notifTitle}</strong>
          <p className="t-sm text-mute">{x.sync.notifSub}</p>
          {perm === "granted" ? (
            <p className="rounded-xl bg-ok-soft p-3 text-sm text-ok">{x.sync.on}</p>
          ) : perm === "unsupported" || perm === "ios" ? (
            <p className="t-sm text-mute">{perm === "ios" ? iosNotif : x.sync.unsupported}</p>
          ) : (
            <button className="btn btn-primary self-start" onClick={async () => setPerm(await askNotifications())}>
              <Icon name="bell" size={18} /> {x.sync.enable}
            </button>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={!off}
              onChange={(e) => setOff(!e.target.checked)}
            />
            {x.sync.inApp}
          </label>
        </div>
        <div className="card flex flex-col gap-3 p-5">
          <strong>{x.sync.icsTitle}</strong>
          <p className="t-sm text-mute">{x.sync.icsSub}</p>
          <button className="btn btn-soft self-start" onClick={exportIcs}>
            <Icon name="download" size={18} /> {x.sync.export}
          </button>
          <ol className="list-decimal ps-5 t-xs text-mute">
            {x.sync.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      </div>
    </Section>
  );
}
