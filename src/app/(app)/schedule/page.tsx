"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { termSettings, termWeek } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { addItem, removeItem, useCol, type Lecture, type Subject } from "@/lib/data";

export default function SchedulePage() {
  const { t } = useI18n();
  const lectures = useCol<Lecture>("lectures").items;
  const subjects = useCol<Subject>("subjects").items;
  const x = useX();
  const [form, setForm] = useState({ subjectId: "", day: 0, start: "08:00", end: "09:40", room: "", weeks: "all" as "all" | "odd" | "even" });
  const [term, setTerm] = useState<{ start: string; end: string } | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setTerm(termSettings.get()), []);
  const week = term ? termWeek(term.start) : 1;
  const today = new Date().getDay();

  const add = async () => {
    if (!form.subjectId) return;
    await addItem("lectures", form);
  };
  const name = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const days = [0, 1, 2, 3, 4];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.schedule} sub={x.schedule.sub} icon="clock">
        <Link href="/calendar" className="btn btn-ghost">
          <Icon name="calendar" size={18} /> {x.nav.calendar}
        </Link>
      </PageHeader>
      {term && (
        <div className="card flex flex-wrap items-end gap-4 p-5">
          <div className="flex flex-1 flex-col">
            <strong className="t-lg">{x.schedule.week.replace("{n}", String(week))}</strong>
            <span className="t-sm text-mute">{week % 2 ? x.schedule.oddWeek : x.schedule.evenWeek}</span>
          </div>
          <label className="field">
            <span className="field-label">{x.schedule.termStart}</span>
            <input
              className="input"
              type="date"
              value={term.start}
              onChange={(e) => {
                const v = { ...term, start: e.target.value };
                setTerm(v);
                termSettings.set(v);
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">{x.schedule.termEnd}</span>
            <input
              className="input"
              type="date"
              value={term.end}
              onChange={(e) => {
                const v = { ...term, end: e.target.value };
                setTerm(v);
                termSettings.set(v);
              }}
            />
          </label>
        </div>
      )}
      <form
        className="card flex flex-wrap items-end gap-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm font-medium">
          {t.subjectName}
          <select className="input" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
            <option value="" />
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.day}
          <select className="input" value={form.day} onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}>
            {t.days.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.from}
          <input className="input" type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.to}
          <input className="input" type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {x.schedule.weeks}
          <select className="input" value={form.weeks} onChange={(e) => setForm({ ...form, weeks: e.target.value as "all" | "odd" | "even" })}>
            <option value="all">{x.schedule.w.all}</option>
            <option value="odd">{x.schedule.w.odd}</option>
            <option value="even">{x.schedule.w.even}</option>
          </select>
        </label>
        <label className="flex w-32 flex-col gap-1.5 text-sm font-medium">
          {t.room}
          <input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
        </label>
        <button className="btn btn-primary">
          <Icon name="plus" size={18} /> {t.addLecture}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        {days.map((d) => (
          <div key={d} className="flex flex-col gap-2">
            <strong className={`px-1 text-sm ${d === today ? "text-acc" : "text-mute"}`}>
              {t.days[d]} {d === today && <span className="rounded-full bg-acc-soft px-2 py-0.5 text-xs">{x.schedule.today}</span>}
            </strong>
            {lectures
              .filter((l) => l.day === d)
              .sort((a, b) => a.start.localeCompare(b.start))
              .map((l) => (
                <div key={l.id} className="card flex flex-col gap-1 !rounded-2xl p-4">
                  <div className="flex items-start gap-2">
                    <strong className="flex-1 text-sm">{name(l.subjectId)}</strong>
                    <button className="text-mute hover:text-bad" onClick={() => removeItem("lectures", l.id)} aria-label={t.delete}>
                      <Icon name="x" size={16} />
                    </button>
                  </div>
                  <span dir="ltr" className="text-end text-xs text-mute rtl:text-end ltr:text-start">
                    {l.start} – {l.end}
                  </span>
                  {l.room && <span className="text-xs text-mute">{l.room}</span>}
                  {l.weeks && l.weeks !== "all" && (
                    <span className={`self-start rounded-full px-2 py-0.5 text-[11px] ${(l.weeks === "odd") === (week % 2 === 1) ? "bg-ok-soft text-ok" : "bg-bg text-mute"}`}>
                      {x.schedule.w[l.weeks]}
                    </span>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
