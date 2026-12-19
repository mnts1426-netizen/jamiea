"use client";

import { useState } from "react";
import { celebrate } from "@/lib/celebrate";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader, Tabs } from "@/components/ui";
import { addItem, removeItem, updateItem, useCol, type Priority, type Repeat, type Subject, type Task } from "@/lib/data";
import { addDays, dayKey } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";

type Filter = "today" | "upcoming" | "all" | "done";
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const TONE: Record<Priority, string> = { high: "bg-bad-soft text-bad", medium: "bg-warm-soft text-warm", low: "bg-ok-soft text-ok" };

export default function TasksPage() {
  const { t } = useI18n();
  const x = useX();
  const tasks = useCol<Task>("tasks").items;
  const subjects = useCol<Subject>("subjects").items;
  const empty = { title: "", due: "", time: "", exam: false, subjectId: "", priority: "medium" as Priority, repeat: "none" as Repeat };
  const [form, setForm] = useState(empty);
  const [filter, setFilter] = useState<Filter>("today");
  const [open, setOpen] = useState("");
  const [sub, setSub] = useState("");
  const today = dayKey();

  const add = async () => {
    if (!form.title.trim()) return;
    await addItem("tasks", {
      title: form.title.trim(),
      due: form.due || (form.repeat !== "none" ? today : ""),
      time: form.time,
      done: false,
      kind: form.exam ? "exam" : "task",
      subjectId: form.subjectId,
      priority: form.priority,
      repeat: form.repeat,
      subtasks: [],
    });
    setForm(empty);
  };

  // Finishing a repeating task schedules the next one.
  const toggle = async (task: Task) => {
    if (!task.done) celebrate("small");
    await updateItem("tasks", task.id, { done: !task.done });
    if (!task.done && task.repeat && task.repeat !== "none") {
      const base = task.due && task.due > today ? task.due : today;
      const { id: _id, ...rest } = task;
      void _id;
      await addItem("tasks", { ...rest, done: false, due: addDays(base, task.repeat === "daily" ? 1 : 7), subtasks: (task.subtasks ?? []).map((s) => ({ ...s, done: false })) });
    }
  };

  const inFilter = (task: Task) =>
    filter === "done"
      ? task.done
      : task.done
        ? false
        : filter === "today"
          ? !task.due || task.due <= today
          : filter === "upcoming"
            ? !!task.due && task.due > today
            : true;
  const sorted = tasks
    .filter(inFilter)
    .sort((a, b) => (a.due ?? "9").localeCompare(b.due ?? "9") || RANK[a.priority ?? "medium"] - RANK[b.priority ?? "medium"]);
  const subjectName = (id?: string) => subjects.find((s) => s.id === id)?.name;
  const count = (f: Filter) => tasks.filter((task) => (f === "done" ? task.done : !task.done && (f === "today" ? !task.due || task.due <= today : f === "upcoming" ? !!task.due && task.due > today : true))).length;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <PageHeader title={t.tasks} sub={x.tasks.sub} icon="check" />
      <form
        className="card flex flex-col gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="field min-w-60 flex-1">
            <span className="field-label">{t.taskTitle}</span>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </label>
          <button className="btn btn-primary">
            <Icon name="plus" size={18} /> {t.addTask}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <label className="field">
            <span className="field-label">{t.dueDate}</span>
            <input className="input" type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">{x.tasks.time}</span>
            <input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">{x.tasks.priority}</span>
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
              {(["high", "medium", "low"] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {x.tasks.p[p]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">{x.tasks.repeat}</span>
            <select className="input" value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value as Repeat })}>
              {(["none", "daily", "weekly"] as Repeat[]).map((r) => (
                <option key={r} value={r}>
                  {x.tasks.r[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">{t.subjectOptional}</span>
            <select className="input" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              <option value="">{t.noSubject}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="check self-start">
          <input type="checkbox" checked={form.exam} onChange={(e) => setForm({ ...form, exam: e.target.checked })} />
          {t.isExam}
        </label>
      </form>

      <Tabs
        tabs={(["today", "upcoming", "all", "done"] as Filter[]).map((f) => ({ key: f, label: x.tasks.f[f], count: count(f) }))}
        value={filter}
        onChange={setFilter}
      />

      <div className="flex flex-col gap-2">
        {sorted.length === 0 && <Empty icon="success" title={filter === "done" ? x.tasks.noneDone : x.tasks.none} />}
        {sorted.map((task) => {
          const subs = task.subtasks ?? [];
          const doneSubs = subs.filter((s) => s.done).length;
          const late = !task.done && task.due && task.due < today;
          const expanded = open === task.id;
          return (
            <div key={task.id} className="card flex flex-col !rounded-2xl">
              <div className="flex min-h-14 items-center gap-3 px-4">
                <button
                  onClick={() => toggle(task)}
                  aria-label={task.title}
                  className={`flex size-6 shrink-0 items-center justify-center rounded-md ${task.done ? "bg-ok text-white" : "border-2 border-line"}`}
                >
                  {task.done && <Icon name="done" size={14} />}
                </button>
                <button className="flex flex-1 flex-col py-2 text-start" onClick={() => setOpen(expanded ? "" : task.id)} aria-expanded={expanded}>
                  <span className={task.done ? "text-mute line-through" : "font-medium"}>{task.title}</span>
                  <span className={`text-xs ${late ? "text-bad" : "text-mute"}`}>
                    {[subjectName(task.subjectId), task.due && (late ? `${x.tasks.late} · ${task.due}` : task.due), task.time, subs.length ? `${doneSubs}/${subs.length}` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </button>
                {task.repeat && task.repeat !== "none" && <Icon name="repeat" size={16} className="text-mute" />}
                {task.priority && <span className={`hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline ${TONE[task.priority]}`}>{x.tasks.p[task.priority]}</span>}
                {task.kind === "exam" && <span className="rounded-full bg-warm-soft px-2.5 py-1 text-xs font-semibold text-warm">{t.isExam}</span>}
                <button className="text-mute hover:text-bad" onClick={() => removeItem("tasks", task.id)} aria-label={t.delete}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
              {expanded && (
                <div className="flex flex-col gap-2 border-t border-line px-4 py-3 ps-14">
                  {subs.map((s, i) => (
                    <label key={i} className="check">
                      <input
                        type="checkbox"
                        checked={s.done}
                        onChange={() => updateItem("tasks", task.id, { subtasks: subs.map((y, j) => (j === i ? { ...y, done: !y.done } : y)) })}
                      />
                      <span className={s.done ? "text-mute line-through" : ""}>{s.title}</span>
                      <button
                        type="button"
                        className="text-mute hover:text-bad"
                        onClick={() => updateItem("tasks", task.id, { subtasks: subs.filter((_, j) => j !== i) })}
                        aria-label={t.delete}
                      >
                        <Icon name="x" size={14} />
                      </button>
                    </label>
                  ))}
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!sub.trim()) return;
                      void updateItem("tasks", task.id, { subtasks: [...subs, { title: sub.trim(), done: false }] });
                      setSub("");
                    }}
                  >
                    <input className="input !min-h-10" value={sub} onChange={(e) => setSub(e.target.value)} placeholder={x.tasks.addSub} aria-label={x.tasks.addSub} />
                    <button className="btn btn-soft btn-sm" aria-label={x.tasks.addSub} title={x.tasks.addSub}>
                      <Icon name="plus" size={16} />
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
