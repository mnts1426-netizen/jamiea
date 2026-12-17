"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { CategoryChip } from "@/components/CategoryChip";
import { Empty, PageHeader } from "@/components/ui";
import { useI18n } from "@/components/Providers";
import { useCol, type FileItem, type Quiz, type Subject } from "@/lib/data";
import type { Note } from "@/lib/study";
import { typeLabel } from "@/lib/fileTypes";
import { useM } from "@/lib/dictionary-mobile";

/* "ملفاتي", "ملخصاتي" and "اختباراتي": everything of one kind from every subject, in one searchable list.
   Each row opens its subject on the right tab, where the tools for it live. */

type Kind = "files" | "summaries" | "quizzes";
type Row = { id: string; title: string; subjectId: string; meta: string; badge?: ReactNode; icon: IconName; tab: string };

const kb = (n: number) => (n >= 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function MyList({ kind }: { kind: Kind }) {
  const m = useM().mine;
  const { fmt } = useI18n();
  const { items: subjects, ready: subjectsReady } = useCol<Subject>("subjects");
  const files = useCol<FileItem>("files");
  const notes = useCol<Note>("notes");
  const quizzes = useCol<Quiz>("quizzes");
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState("");

  const source = kind === "files" ? files : kind === "summaries" ? notes : quizzes;
  const ready = source.ready && subjectsReady;

  const rows: Row[] = useMemo(() => {
    if (kind === "files")
      return files.items.map((f) => ({
        id: f.id, title: f.name, subjectId: f.subjectId, tab: "files", icon: "file" as IconName,
        meta: `${typeLabel(f.contentType)} · ${kb(f.size)}`, badge: <CategoryChip category={f.category} />,
      }));
    if (kind === "summaries")
      return notes.items.map((n) => ({
        id: n.id, title: n.title, subjectId: n.subjectId, tab: "notes", icon: (n.kind === "transcript" ? "mic" : "note") as IconName,
        meta: m.kinds[n.kind ?? "note"], badge: undefined,
      }));
    return quizzes.items.map((z) => ({
      id: z.id, title: z.title, subjectId: z.subjectId, tab: "quizzes", icon: "check" as IconName,
      meta: fmt(m.questions, { n: z.questions?.length ?? 0 }), badge: undefined,
    }));
  }, [kind, files.items, notes.items, quizzes.items, m, fmt]);

  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => (!subject || r.subjectId === subject) && (!needle || r.title.toLowerCase().includes(needle)));
  const name = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const title = kind === "files" ? m.files : kind === "summaries" ? m.summaries : m.quizzes;
  const sub = kind === "files" ? m.filesSub : kind === "summaries" ? m.summariesSub : m.quizzesSub;
  const icon: IconName = kind === "files" ? "file" : kind === "summaries" ? "note" : "check";
  const empty = kind === "files" ? m.emptyFiles : kind === "summaries" ? m.emptySummaries : m.emptyQuizzes;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <PageHeader title={title} sub={sub} icon={icon} />

      {ready && rows.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="flex h-11 flex-1 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-3">
            <Icon name="search" size={18} className="t-muted" />
            <input className="min-w-0 flex-1 bg-transparent outline-none" placeholder={m.search} aria-label={m.search} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <select className="input sm:w-56" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label={m.allSubjects}>
            <option value="">{m.allSubjects}</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      )}

      {!ready ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-16" />)}
        </div>
      ) : rows.length === 0 ? (
        <Empty icon={icon} title={empty} sub={m.emptySub}>
          <Link href="/subjects" className="btn btn-primary">{m.goSubjects}</Link>
        </Empty>
      ) : shown.length === 0 ? (
        <Empty icon="search" title={m.noMatch} />
      ) : (
        <ul className="card divide-y divide-border">
          {shown.map((r) => (
            <li key={r.id}>
              <Link href={`/subjects/${r.subjectId}?tab=${r.tab}`} className="flex items-center gap-3 p-4 hover:bg-surface-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
                  <Icon name={r.icon} size={20} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="t-sm truncate font-semibold">{r.title}</span>
                  <span className="t-xs t-muted truncate">{[name(r.subjectId), r.meta].filter(Boolean).join(" · ")}</span>
                </span>
                {r.badge && <span className="hidden sm:inline-flex">{r.badge}</span>}
                <Icon name="chevronLeft" size={18} className="t-muted shrink-0 ltr:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
