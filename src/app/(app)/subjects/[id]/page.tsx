"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { supabase, SUPABASE_BUCKET } from "@/lib/supabase";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { Markdown } from "@/components/Markdown";
import { QuizView } from "@/components/QuizView";
import { CategoryChip, useCategoryLabel } from "@/components/CategoryChip";
import { AssistantPanel } from "@/components/AssistantPanel";
import {
  addItem,
  callAI,
  callApi,
  CATEGORIES,
  removeItem,
  updateItem,
  useCol,
  type Category,
  type FileItem,
  type Quiz,
  type QuizQuestion,
  type Subject,
} from "@/lib/data";

const MAX = 20 * 1024 * 1024;
type Tab = "all" | Category | "quizzes";
type Level = "short" | "medium" | "detailed";

export default function SubjectPage() {
  const { id } = useParams<{ id: string }>();
  const { t, fmt, locale } = useI18n();
  const catLabel = useCategoryLabel();
  const subject = useCol<Subject>("subjects").items.find((s) => s.id === id);
  const files = useCol<FileItem>("files").items.filter((f) => f.subjectId === id);
  const quizzes = useCol<Quiz>("quizzes").items.filter((q) => q.subjectId === id);
  const [tab, setTab] = useState<Tab>("all");
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<{ file: FileItem; level: Level; text?: string } | null>(null);
  const [quiz, setQuiz] = useState<{ title: string; questions: QuizQuestion[] } | null>(null);
  const [chat, setChat] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setError("");
    if (file.size > MAX) return setError(t.fileTooBig);
    setStatus(t.uploading);
    try {
      const { path, token } = await callApi<{ path: string; token: string }>("/api/files", {
        action: "upload",
        name: file.name,
        contentType: file.type,
        size: file.size,
      });
      const { error: upErr } = await supabase().storage.from(SUPABASE_BUCKET).uploadToSignedUrl(path, token, file, {
        contentType: file.type,
      });
      if (upErr) throw upErr;
      const doc = await addItem("files", {
        subjectId: id,
        name: file.name,
        path,
        size: file.size,
        contentType: file.type,
        category: "other",
      });
      setStatus(t.classifying);
      await callAI("classify", { fileId: doc.id }).catch(() => undefined);
    } catch {
      setError(t.aiError);
    } finally {
      setStatus("");
    }
  };

  const summarize = async (file: FileItem, level: Level) => {
    setSummary({ file, level });
    try {
      const { summary: text } = await callAI<{ summary: string }>("summarize", { fileId: file.id, level, locale });
      setSummary({ file, level, text });
    } catch {
      setSummary({ file, level, text: t.aiError });
    }
  };

  const makeQuiz = async (file: FileItem) => {
    setBusyId(file.id);
    setError("");
    try {
      const q = await callAI<{ title: string; questions: QuizQuestion[] }>("quiz", { fileId: file.id, count: 10, locale });
      setQuiz(q);
    } catch {
      setError(t.aiError);
    } finally {
      setBusyId("");
    }
  };

  // Files are private: each open asks the server for a link that works for one hour.
  const open = async (file: FileItem) => {
    const win = window.open("", "_blank");
    try {
      const { url } = await callApi<{ url: string }>("/api/files", { action: "open", fileId: file.id });
      if (win) win.location.href = url;
      else window.location.assign(url);
    } catch {
      win?.close();
      setError(t.aiError);
    }
  };

  const remove = async (file: FileItem) => {
    if (!confirm(t.confirmDelete)) return;
    await callApi("/api/files", { action: "delete", fileId: file.id }).catch(() => undefined);
    await removeItem("files", file.id);
  };

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "all", label: t.all, count: files.length },
    ...CATEGORIES.map((c) => ({ key: c as Tab, label: catLabel(c), count: files.filter((f) => f.category === c).length })).filter(
      (x) => x.count > 0,
    ),
    { key: "quizzes", label: t.myQuizzes, count: quizzes.length },
  ];
  const shown = tab === "all" ? files : files.filter((f) => f.category === tab);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-mute">
          <Link href="/subjects" className="text-acc">
            {t.subjects}
          </Link>{" "}
          / {subject?.name}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="flex-1 text-3xl font-bold">{subject?.name ?? "…"}</h1>
          <button className="btn btn-ghost" onClick={() => setChat(true)}>
            <Icon name="sparkle" size={18} /> {t.assistant}
          </button>
          <button className="btn btn-primary" onClick={() => input.current?.click()} disabled={!!status}>
            <Icon name="upload" size={18} /> {status || t.upload}
          </button>
          <input
            ref={input}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void upload(f);
            }}
          />
        </div>
        <span className="text-xs text-mute">{t.uploadHint}</span>
      </div>

      {error && <p className="rounded-xl bg-bad-soft p-3 text-sm text-bad">{error}</p>}

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-line bg-card p-1.5">
        {tabs.map((x) => (
          <button
            key={x.key}
            onClick={() => setTab(x.key)}
            className={`min-h-10 rounded-xl px-4 text-sm ${tab === x.key ? "bg-acc-soft font-bold text-acc" : "text-ink"}`}
          >
            {x.label} <span className="text-xs opacity-60">{x.count}</span>
          </button>
        ))}
      </div>

      {tab === "quizzes" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quizzes.length === 0 && <p className="text-sm text-mute">{t.noQuizzes}</p>}
          {quizzes.map((q) => (
            <button key={q.id} className="card card-hover flex flex-col gap-2 p-5 text-start" onClick={() => setQuiz(q)}>
              <strong>{q.title}</strong>
              <span className="text-sm text-mute">
                {q.questions.length} {t.questions}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.length === 0 && <p className="text-sm text-mute">{t.noFiles}</p>}
          {shown.map((f) => (
            <div key={f.id} className="card card-hover flex flex-col gap-3 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded-xl bg-bg text-[11px] font-bold text-mute">
                  {f.contentType === "application/pdf" ? "PDF" : "IMG"}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <button onClick={() => open(f)} className="truncate text-start font-semibold hover:text-acc" title={t.open}>
                    {f.name}
                  </button>
                  <span className="text-xs text-mute">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
                </div>
                <button className="text-mute hover:text-bad" onClick={() => remove(f)} aria-label={t.delete}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <CategoryChip category={f.category} />
                <select
                  aria-label={t.all}
                  className="ms-auto rounded-lg border border-line bg-card px-2 py-1 text-xs"
                  value={f.category}
                  onChange={(e) => updateItem("files", f.id, { category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {catLabel(c)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-soft !min-h-9 flex-1 !px-3 text-xs" onClick={() => summarize(f, "medium")}>
                  {t.summarize}
                </button>
                <button className="btn btn-soft !min-h-9 flex-1 !px-3 text-xs" onClick={() => makeQuiz(f)} disabled={busyId === f.id}>
                  {busyId === f.id ? t.working : t.makeQuiz}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {summary && (
        <Modal title={fmt(t.summaryOf, { name: summary.file.name })} onClose={() => setSummary(null)}>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-mute">{t.summaryLevel}:</span>
            {(["short", "medium", "detailed"] as Level[]).map((l) => (
              <button
                key={l}
                className={`rounded-full px-3 py-1.5 ${summary.level === l ? "bg-acc text-acc-ink" : "bg-bg"}`}
                onClick={() => summarize(summary.file, l)}
              >
                {t[l]}
              </button>
            ))}
          </div>
          {summary.text ? <Markdown>{summary.text}</Markdown> : <p className="animate-pulse text-mute">{t.working}</p>}
        </Modal>
      )}

      {quiz && (
        <Modal title={quiz.title} onClose={() => setQuiz(null)}>
          <QuizView questions={quiz.questions} />
        </Modal>
      )}

      <AssistantPanel open={chat} onClose={() => setChat(false)} subject={subject?.name} />
    </div>
  );
}
