"use client";

import { useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { addItem, removeItem, updateItem, useCol, type Subject, type Task } from "@/lib/data";

export default function TasksPage() {
  const { t } = useI18n();
  const tasks = useCol<Task>("tasks").items;
  const subjects = useCol<Subject>("subjects").items;
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [exam, setExam] = useState(false);
  const [subjectId, setSubjectId] = useState("");

  const add = async () => {
    if (!title.trim()) return;
    await addItem("tasks", { title: title.trim(), due, done: false, kind: exam ? "exam" : "task", subjectId });
    setTitle("");
    setDue("");
    setExam(false);
  };

  const sorted = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? "9").localeCompare(b.due ?? "9"));
  const subjectName = (id?: string) => subjects.find((s) => s.id === id)?.name;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">{t.tasks}</h1>
      <form
        className="card flex flex-wrap items-end gap-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <label className="flex min-w-60 flex-1 flex-col gap-1.5 text-sm font-medium">
          {t.taskTitle}
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.dueDate}
          <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.subjectOptional}
          <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">{t.noSubject}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-[46px] items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={exam} onChange={(e) => setExam(e.target.checked)} className="size-4 accent-[var(--acc)]" />
          {t.isExam}
        </label>
        <button className="btn btn-primary">
          <Icon name="plus" size={18} /> {t.addTask}
        </button>
      </form>

      <div className="flex flex-col gap-2">
        {sorted.length === 0 && <p className="text-mute">{t.noTasks}</p>}
        {sorted.map((task) => (
          <div key={task.id} className="card flex min-h-14 items-center gap-3 !rounded-2xl px-4">
            <button
              onClick={() => updateItem("tasks", task.id, { done: !task.done })}
              aria-label={task.title}
              className={`flex size-6 shrink-0 items-center justify-center rounded-md ${task.done ? "bg-ok text-white" : "border-2 border-line"}`}
            >
              {task.done && <Icon name="done" size={14} />}
            </button>
            <div className="flex flex-1 flex-col py-2">
              <span className={task.done ? "text-mute line-through" : "font-medium"}>{task.title}</span>
              <span className="text-xs text-mute">
                {[subjectName(task.subjectId), task.due].filter(Boolean).join(" · ")}
              </span>
            </div>
            {task.kind === "exam" && <span className="rounded-full bg-warm-soft px-2.5 py-1 text-xs font-semibold text-warm">{t.isExam}</span>}
            <button className="text-mute hover:text-bad" onClick={() => removeItem("tasks", task.id)} aria-label={t.delete}>
              <Icon name="trash" size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
