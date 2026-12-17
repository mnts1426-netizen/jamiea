"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Markdown } from "@/components/Markdown";
import { Empty } from "@/components/ui";
import { addItem, callApi, removeItem, updateItem, type FileItem, type QuizQuestion } from "@/lib/data";
import { dayKey, newCard, type Attempt, type Card, type Note } from "@/lib/study";
import { bump } from "@/lib/activity";
import { useX } from "@/lib/dictionary-extra";
import { QuizView } from "@/components/QuizView";
import { FlashDeck } from "@/components/FlashDeck";
import { Modal } from "@/components/Modal";
import { usePlay } from "@/lib/dictionary-play";
import { parseApkg, parseCards } from "@/lib/importCards";

/* Pieces of the subject page: notes, flashcards, the mock exam and the file picker for the AI tools. */

export function NotesTab({ subjectId, notes, onTool }: { subjectId: string; notes: Note[]; onTool?: (tool: "flashcards" | "mindmap", text: string) => void }) {
  const x = useX();
  const { t } = useI18n();
  const [edit, setEdit] = useState<Partial<Note> | null>(null);
  const [preview, setPreview] = useState(false);

  const save = async () => {
    if (!edit) return;
    const data = { subjectId, title: edit.title?.trim() || x.notes.untitled, body: edit.body ?? "", kind: edit.kind ?? "note" };
    if (edit.id) await updateItem("notes", edit.id, data);
    else {
      await addItem("notes", data);
      bump("notes");
    }
    setEdit(null);
  };

  if (edit)
    return (
      <div className="card flex flex-col gap-3 p-5">
        <input className="input !text-lg font-bold" placeholder={x.notes.titlePh} value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} aria-label={x.notes.titlePh} />
        <div className="flex gap-2 text-sm">
          <button className={`rounded-full px-3 py-1.5 ${!preview ? "bg-acc text-acc-ink" : "bg-bg"}`} onClick={() => setPreview(false)}>
            {x.notes.write}
          </button>
          <button className={`rounded-full px-3 py-1.5 ${preview ? "bg-acc text-acc-ink" : "bg-bg"}`} onClick={() => setPreview(true)}>
            {x.notes.preview}
          </button>
          <span className="ms-auto self-center text-xs text-mute">{x.notes.mdHint}</span>
        </div>
        {preview ? (
          <div className="min-h-64 rounded-xl bg-bg p-4">
            <Markdown>{edit.body || "…"}</Markdown>
          </div>
        ) : (
          <textarea className="input min-h-72 py-3 leading-7" value={edit.body ?? ""} onChange={(e) => setEdit({ ...edit, body: e.target.value })} placeholder={x.notes.bodyPh} aria-label={x.notes.bodyPh} />
        )}
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={save}>
            {t.save}
          </button>
          <button className="btn btn-ghost" onClick={() => setEdit(null)}>
            {t.cancel}
          </button>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <button className="btn btn-primary" onClick={() => { setPreview(false); setEdit({}); }}>
          <Icon name="plus" size={18} /> {x.notes.add}
        </button>
      </div>
      {notes.length === 0 ? (
        <Empty icon="note" title={x.notes.emptyTitle} sub={x.notes.emptySub} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {notes.map((n) => (
            <div key={n.id} className="card card-hover flex flex-col gap-2 p-5">
              <div className="flex items-start gap-2">
                <Icon name={n.kind === "transcript" ? "mic" : n.kind === "guide" ? "map" : "note"} size={18} className="mt-1 text-acc" />
                <button className="flex-1 text-start font-semibold hover:text-acc" onClick={() => { setPreview(true); setEdit(n); }}>
                  {n.title}
                </button>
                <button className="text-mute hover:text-bad" onClick={() => confirm(t.confirmDelete) && removeItem("notes", n.id)} aria-label={t.delete}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
              <p className="line-clamp-4 text-sm text-mute">{n.body.replace(/[#*_`>|-]/g, " ").slice(0, 300)}</p>
              {onTool && n.body.length >= 20 && (
                <div className="mt-auto flex gap-2 pt-1">
                  <button className="btn btn-soft btn-sm flex-1" onClick={() => onTool("flashcards", n.body)}>
                    <Icon name="cards" size={14} /> {x.tools.flashcards}
                  </button>
                  <button className="btn btn-ghost btn-sm flex-1" onClick={() => onTool("mindmap", n.body)}>
                    <Icon name="map" size={14} /> {x.tools.mindmap}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CardsTab({ subjectId, cards }: { subjectId: string; cards: Card[] }) {
  const x = useX();
  const { t } = useI18n();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const P = usePlay();
  const [practice, setPractice] = useState(false);
  const [importing, setImporting] = useState(false);
  const [shareMsg, setShareMsg] = useState("");
  const today = dayKey();
  const due = cards.filter((c) => c.due <= today).length;
  const share = async () => {
    setShareMsg("");
    try {
      const { id } = await callApi<{ id: string }>("/api/share", { kind: "cards", subjectId });
      const url = `${window.location.origin}/s/${id}`;
      if (navigator.share) await navigator.share({ url }).catch(() => undefined);
      else {
        await navigator.clipboard.writeText(url);
        setShareMsg(P.sharing.cardsCopied);
      }
    } catch {
      setShareMsg(t.aiError);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <div className="flex flex-1 flex-col">
          <strong className="t-lg">{x.cards.dueNow.replace("{n}", String(due))}</strong>
          <span className="t-sm text-mute">{x.cards.total.replace("{n}", String(cards.length))}</span>
        </div>
        <Link href={`/review?subject=${subjectId}`} className={`btn btn-primary ${due ? "" : "pointer-events-none opacity-50"}`}>
          <Icon name="play" size={16} /> {x.cards.reviewNow}
        </Link>
        {cards.length > 0 && (
          <>
            <button className="btn btn-soft" onClick={() => setPractice(true)}><Icon name="cards" size={16} /> {P.sharing.practice}</button>
            <button className="btn btn-ghost" onClick={() => void share()}><Icon name="share" size={16} /> {P.sharing.cards}</button>
          </>
        )}
        <button className="btn btn-ghost" onClick={() => setImporting(true)}><Icon name="download" size={16} /> {P.importCards.button}</button>
        {shareMsg && <p className="t-sm t-muted w-full" role="status">{shareMsg}</p>}
      </div>
      {importing && (
        <ImportCards
          onClose={() => setImporting(false)}
          onSave={async (list) => {
            await Promise.all(list.map((c) => addItem("cards", newCard(subjectId, c.front, c.back))));
            setImporting(false);
            setShareMsg(fmtN(P.importCards.done, list.length));
          }}
        />
      )}
      {practice && (
        <Modal title={P.sharing.practice} onClose={() => setPractice(false)}>
          <FlashDeck cards={cards.map((c) => ({ front: c.front, back: c.back }))} />
        </Modal>
      )}
      <form
        className="card flex flex-wrap items-end gap-3 p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!front.trim() || !back.trim()) return;
          await addItem("cards", newCard(subjectId, front.trim(), back.trim()));
          setFront("");
          setBack("");
        }}
      >
        <label className="field min-w-48 flex-1">
          <span className="field-label">{x.cards.front}</span>
          <input className="input" value={front} onChange={(e) => setFront(e.target.value)} />
        </label>
        <label className="field min-w-48 flex-1">
          <span className="field-label">{x.cards.back}</span>
          <input className="input" value={back} onChange={(e) => setBack(e.target.value)} />
        </label>
        <button className="btn btn-soft">
          <Icon name="plus" size={18} /> {x.cards.add}
        </button>
      </form>
      {cards.length === 0 ? (
        <Empty icon="cards" title={x.cards.emptyTitle} sub={x.cards.emptySub} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((c) => (
            <div key={c.id} className="card flex flex-col gap-2 p-4">
              <div className="flex items-start gap-2">
                <strong className="flex-1 text-sm">{c.front}</strong>
                <button className="text-mute hover:text-bad" onClick={() => removeItem("cards", c.id)} aria-label={t.delete}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
              <p className="text-sm text-mute">{c.back}</p>
              <span className={`self-start rounded-full px-2.5 py-0.5 text-xs ${c.due <= today ? "bg-warm-soft text-warm" : "bg-ok-soft text-ok"}`}>
                {c.due <= today ? x.cards.due : `${x.cards.next} ${c.due}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Choose up to three files of the subject for an AI tool. */
export function FilePicker({ files, onPick, max = 3, cta }: { files: FileItem[]; onPick: (ids: string[]) => void; max?: number; cta: string }) {
  const x = useX();
  const [sel, setSel] = useState<string[]>(files.slice(0, 1).map((f) => f.id));
  if (!files.length) return <Empty icon="file" title={x.tools.needFiles} />;
  return (
    <div className="flex flex-col gap-3">
      <p className="t-sm text-mute">{x.tools.pickFiles.replace("{n}", String(max))}</p>
      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {files.map((f) => {
          const on = sel.includes(f.id);
          return (
            <label key={f.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm ${on ? "border-acc bg-acc-soft" : "border-line"}`}>
              <input
                type="checkbox"
                className="size-4 accent-[var(--acc)]"
                checked={on}
                disabled={!on && sel.length >= max}
                onChange={() => setSel(on ? sel.filter((s) => s !== f.id) : [...sel, f.id])}
              />
              <span className="flex-1 truncate">{f.name}</span>
            </label>
          );
        })}
      </div>
      <button className="btn btn-primary" disabled={!sel.length} onClick={() => onPick(sel)}>
        {cta}
      </button>
    </div>
  );
}

/** Saves the result of a quiz, so the weak-topics report can learn from wrong answers. */
export const saveAttempt = (a: Omit<Attempt, "id" | "day">) => {
  bump("quizzes");
  return addItem("attempts", { ...a, day: dayKey() });
};

/** A mock exam against the clock: one and a half minutes a question. */
export function MockExam({ subjectId, title, questions }: { subjectId: string; title: string; questions: QuizQuestion[] }) {
  const x = useX();
  const total = Math.round(questions.length * 90);
  const [left, setLeft] = useState(total);
  const [done, setDone] = useState(false);
  // Counted from the start time, so the clock stays right when the screen turns off.
  useEffect(() => {
    if (done) return;
    const endAt = Date.now() + left * 1000;
    const tick = () => setLeft(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
    const id = setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
    // Restarts only when the exam ends; `left` is read once as the starting point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="flex flex-col gap-4">
      <div className={`sticky top-0 z-10 flex items-center gap-3 rounded-2xl p-3 ${left === 0 ? "bg-bad-soft text-bad" : left < 120 ? "bg-warm-soft text-warm" : "bg-acc-soft text-acc"}`}>
        <Icon name="timer" size={20} />
        <strong dir="ltr" className="t-lg">
          {mm}:{ss}
        </strong>
        <span className="flex-1 text-sm">{left === 0 && !done ? x.mock.timeUp : x.mock.hint}</span>
      </div>
      <QuizView
        questions={questions}
        onCheck={(score, wrong) => {
          setDone(true);
          void saveAttempt({ subjectId, title, score, total: questions.length, wrong, mock: true });
        }}
      />
    </div>
  );
}

const fmtN = (s: string, n: number) => s.replace("{n}", String(n));

/** Paste or choose a Quizlet or Anki export; shows how many cards it found before adding them. */
function ImportCards({ onClose, onSave }: { onClose: () => void; onSave: (cards: { front: string; back: string }[]) => Promise<void> }) {
  const P = usePlay().importCards;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [bad, setBad] = useState(false);
  const cards = parseCards(text);
  return (
    <Modal title={P.title} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <p className="t-sm t-muted">{P.how}</p>
        <label className="field">
          <span className="field-label">{P.paste}</span>
          <textarea className="input min-h-40 py-2" dir="auto" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{P.file}</span>
          <input
            type="file"
            accept=".apkg,.colpkg,.txt,.csv,.tsv,text/plain,text/csv"
            className="t-sm"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setBad(false);
              if (!f) return;
              if (/\.(apkg|colpkg)$/i.test(f.name)) {
                // An Anki package is read here in the browser; its cards become lines like a text export.
                if (f.size > 60_000_000) return setBad(true);
                setReading(true);
                try {
                  const found = await parseApkg(f);
                  if (found.length) setText(found.map((c) => `${c.front}\t${c.back}`).join("\n"));
                  else setBad(true);
                } catch {
                  setBad(true);
                }
                setReading(false);
              } else if (f.size < 3_000_000) setText(await f.text());
            }}
          />
        </label>
        {reading && <p className="t-sm t-muted flex items-center gap-2" role="status"><span className="spinner" /> {P.reading}</p>}
        {bad && <p className="alert alert-warning" role="alert">{P.badApkg}</p>}
        {text.trim() && (
          cards.length ? (
            <div className="flex flex-col gap-2">
              <strong className="t-sm">{fmtN(P.found, cards.length)}</strong>
              <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto">
                {cards.slice(0, 5).map((c, i) => (
                  <li key={i} className="t-sm rounded-lg border border-border px-3 py-2"><strong>{c.front}</strong> <span className="t-muted">— {c.back}</span></li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="alert alert-warning" role="status">{P.none}</p>
          )
        )}
        <button
          className="btn btn-primary"
          disabled={!cards.length || busy}
          onClick={async () => {
            setBusy(true);
            await onSave(cards).catch(() => undefined);
            setBusy(false);
          }}
        >
          {busy ? <span className="spinner" /> : <Icon name="plus" size={18} />} {fmtN(P.save, cards.length)}
        </button>
      </div>
    </Modal>
  );
}
