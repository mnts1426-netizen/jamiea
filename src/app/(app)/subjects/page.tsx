"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { CategoryChip } from "@/components/CategoryChip";
import { addItem, useCol, type FileItem, type Subject } from "@/lib/data";
import { TrySample } from "@/components/Sample";

export default function SubjectsPage() {
  return (
    <Suspense>
      <Subjects />
    </Suspense>
  );
}

function Subjects() {
  const { t, fmt } = useI18n();
  const q = (useSearchParams().get("q") ?? "").trim().toLowerCase();
  const { items: subjects, ready } = useCol<Subject>("subjects");
  const files = useCol<FileItem>("files").items;
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const save = async () => {
    if (!name.trim()) return;
    await addItem("subjects", { name: name.trim(), code: code.trim() });
    setName("");
    setCode("");
    setAdding(false);
  };

  const matches = q ? files.filter((f) => f.name.toLowerCase().includes(q)) : [];
  const shown = q ? subjects.filter((s) => s.name.toLowerCase().includes(q) || s.code?.toLowerCase().includes(q)) : subjects;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-3xl font-bold">{t.subjects}</h1>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} /> {t.addSubject}
        </button>
      </div>

      {adding && (
        <form
          className="card flex flex-wrap items-end gap-3 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="flex min-w-56 flex-1 flex-col gap-1.5 text-sm font-medium">
            {t.subjectName}
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus required />
          </label>
          <label className="flex w-48 flex-col gap-1.5 text-sm font-medium">
            {t.subjectCode}
            <input className="input" value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <button className="btn btn-primary">{t.save}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>
            {t.cancel}
          </button>
        </form>
      )}

      {matches.length > 0 && (
        <div className="card flex flex-col gap-3 p-5">
          {matches.map((f) => (
            <Link key={f.id} href={`/subjects/${f.subjectId}`} className="flex items-center gap-3">
              <Icon name="file" className="text-mute" />
              <span className="flex-1 text-sm font-semibold">{f.name}</span>
              <CategoryChip category={f.category} />
            </Link>
          ))}
        </div>
      )}

      {ready && subjects.length === 0 && !adding && (
        <div className="card flex flex-col items-center gap-4 p-12 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-acc-soft text-acc">
            <Icon name="book" size={28} />
          </div>
          <p className="text-mute">{t.noSubjects}</p>
          <button className="btn btn-primary" onClick={() => setAdding(true)}>
            {t.addSubject}
          </button>
          <TrySample />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((s, i) => (
          <Link key={s.id} href={`/subjects/${s.id}`} className="card card-hover flex flex-col gap-4 p-6">
            <div
              className="flex size-12 items-center justify-center rounded-2xl text-lg font-bold"
              style={{ background: `var(--${["acc", "warm", "ok"][i % 3]}-soft)`, color: `var(--${["acc", "warm", "ok"][i % 3]})` }}
            >
              {s.name.slice(0, 1)}
            </div>
            <div className="flex flex-col gap-1">
              <strong className="text-lg">{s.name}</strong>
              <span className="text-sm text-mute">
                {s.code ? `${s.code} · ` : ""}
                {fmt(t.filesCount, { n: files.filter((f) => f.subjectId === s.id).length })}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
