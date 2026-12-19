"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { supabase, SUPABASE_BUCKET } from "@/lib/supabase";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { ACCEPT, isAudio, maxSize, typeLabel, uploadType } from "@/lib/fileTypes";
import { audioDuration, SourcesTab, TranscribeFile } from "@/components/Workspace";
import { useMd } from "@/lib/dictionary-media";
import { reportError } from "@/components/ErrorReporter";
import { Modal } from "@/components/Modal";
import { Markdown } from "@/components/Markdown";
import { AiNote } from "@/components/TrustGate";
import { QuizView } from "@/components/QuizView";
import { CategoryChip, useCategoryLabel } from "@/components/CategoryChip";
import { Tabs } from "@/components/ui";
import { Speak } from "@/components/Speak";
import { MindMap, mapToMarkdown, type MapNode } from "@/components/MindMap";
import { Recorder } from "@/components/Recorder";
import { SlideDeck, InfographicView, deckToMarkdown, infoToMarkdown, type Deck, type Infographic } from "@/components/Visuals";
import { AddLink, NextPart } from "@/components/AddLink";
import { dropLocal, getLocal, keepLocal, pdfText } from "@/lib/localFiles";
import { usePlay } from "@/lib/dictionary-play";
import { roomCall } from "@/lib/rooms";
import { CardsTab, FilePicker, MockExam, NotesTab, saveAttempt } from "@/components/SubjectExtras";
import { newCard, type Card, type Note } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";
import { SampleBanner } from "@/components/Sample";
import {
  addItem,
  callAI,
  callApi,
  CATEGORIES,
  removeItem,
  saveFileText,
  updateItem,
  useCol,
  type Category,
  type FileItem,
  type Quiz,
  type QuizQuestion,
  type Subject,
} from "@/lib/data";
import { COMMUNITY_OPEN } from "@/lib/community";

/** "Share to library" shows only while the course library is open (lib/community.ts). */
const LIBRARY_ON = COMMUNITY_OPEN;
type Tab = "files" | "sources" | "notes" | "cards" | "quizzes";
type Tool = "mock" | "guide" | "mindmap" | "flashcards" | "translate" | "cheatsheet" | "slides" | "infographic";
type Result =
  | { kind: "pick"; tool: Tool }
  | { kind: "busy"; tool: Tool }
  | { kind: "guide"; text: string; title: string }
  | { kind: "mindmap"; map: MapNode }
  | { kind: "flashcards"; cards: { front: string; back: string }[] }
  | { kind: "mock"; title: string; questions: QuizQuestion[] }
  | { kind: "slides"; deck: Deck }
  | { kind: "infographic"; info: Infographic }
  | { kind: "record" }
  | { kind: "share"; file: FileItem };
type Level = "short" | "medium" | "detailed";

export default function SubjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t, fmt, locale } = useI18n();
  const catLabel = useCategoryLabel();
  const subject = useCol<Subject>("subjects").items.find((s) => s.id === id);
  const files = useCol<FileItem>("files").items.filter((f) => f.subjectId === id);
  const quizzes = useCol<Quiz>("quizzes").items.filter((q) => q.subjectId === id);
  const x = useX();
  const md = useMd();
  const notes = useCol<Note>("notes").items.filter((n) => n.subjectId === id);
  const cards = useCol<Card>("cards").items.filter((c) => c.subjectId === id);
  const [tab, setTab] = useState<Tab>("files");
  // "ملفاتي" and the other lists link here with ?tab= to open the right tab.
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("tab");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (want === "notes" || want === "cards" || want === "quizzes" || want === "sources") setTab(want);
  }, []);
  const [cat, setCat] = useState<"all" | Category>("all");
  // Pages of a long PDF to summarise, such as "1-20"; empty means the whole file.
  const [pages, setPages] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [menu, setMenu] = useState("");
  const [course, setCourse] = useState("");
  const [shared, setShared] = useState("");
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<{ file: FileItem; level: Level; text?: string } | null>(null);
  const [quiz, setQuiz] = useState<{ id?: string; title: string; questions: QuizQuestion[] } | null>(null);
  const [shareMsg, setShareMsg] = useState("");
  const [linkMsg, setLinkMsg] = useState("");
  const shareQuiz = async (quizId: string) => {
    try {
      const { id: shareId } = await callApi<{ id: string }>("/api/share", { quizId });
      const url = `${window.location.origin}/s/${shareId}`;
      if (navigator.share) await navigator.share({ title: quiz?.title, url }).catch(() => undefined);
      else await navigator.clipboard.writeText(url);
      setShareMsg(md.share.copied);
    } catch {
      setShareMsg(md.share.error);
    }
  };
  const pl = usePlay();
  const liveChallenge = async (quizId: string) => {
    try {
      const { code } = await roomCall<{ code: string; now: number }>({ action: "create", quizId });
      router.push(`/play/${code}`);
    } catch {
      setShareMsg(pl.play.error);
    }
  };
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setError("");
    const contentType = uploadType(file.name, file.type);
    if (!contentType) return setError(t.fileType);
    if (file.size > maxSize(contentType)) return setError(isAudio(contentType) ? md.audio.tooBig : t.fileTooBig);
    const duration = isAudio(contentType) ? await audioDuration(file) : 0;
    setStatus(t.uploading);
    let saved = false;
    try {
      const { path, token } = await callApi<{ path: string; token: string }>("/api/files", {
        action: "upload",
        name: file.name,
        contentType,
        size: file.size,
      });
      const { error: upErr } = await supabase().storage.from(SUPABASE_BUCKET).uploadToSignedUrl(path, token, file, {
        contentType,
      });
      if (upErr) throw upErr;
      const doc = await addItem("files", {
        subjectId: id,
        name: file.name,
        path,
        size: file.size,
        contentType,
        category: "other",
        ...(duration ? { duration } : {}),
      });
      saved = true;
      // The original stays on this device; a PDF's text is read here and saved, so the study tools
      // still work from any device after the cloud copy is removed a few days later.
      void keepLocal(doc.id, file);
      if (contentType === "application/pdf")
        void pdfText(file).then((text) => (text ? saveFileText(doc.id, text) : undefined)).catch(() => undefined);
      else if (contentType.startsWith("text/"))
        void file.text().then((text) => (text.trim() ? saveFileText(doc.id, text.slice(0, 900_000)) : undefined)).catch(() => undefined);
      if (isAudio(contentType)) return;
      setStatus(t.classifying);
      await callAI("classify", { fileId: doc.id }).catch(() => undefined);
    } catch (e) {
      // Sorting the file by AI is a bonus: a failure there must not look like the upload failed.
      if (!saved) {
        setError(t.uploadFailed);
        reportError(`upload failed: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300));
      }
    } finally {
      setStatus("");
    }
  };

  const summarize = async (file: FileItem, level: Level, range = "") => {
    setSummary({ file, level });
    try {
      const { summary: text } = await callAI<{ summary: string }>("summarize", { fileId: file.id, level, locale, ...(range.trim() ? { pages: range.trim() } : {}) });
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

  const runTool = async (tool: Tool, fileIds: string[], text?: string) => {
    setResult({ kind: "busy", tool });
    try {
      const count = tool === "mock" ? 25 : 15;
      // Translation is one file at a time: a long file in another language is already a lot of text.
      if (tool === "translate") fileIds = fileIds.slice(0, 1);
      const r = await callAI<Record<string, unknown>>("study", { mode: tool, fileIds, text, count, locale });
      if (tool === "guide" || tool === "translate" || tool === "cheatsheet") setResult({ kind: "guide", text: String(r.guide), title: `${x.tools[tool]}: ${subject?.name ?? ""}` });
      if (tool === "mindmap") setResult({ kind: "mindmap", map: r.map as MapNode });
      if (tool === "flashcards") setResult({ kind: "flashcards", cards: r.cards as { front: string; back: string }[] });
      if (tool === "mock") setResult({ kind: "mock", title: String(r.title), questions: r.questions as QuizQuestion[] });
      if (tool === "slides") setResult({ kind: "slides", deck: r.deck as Deck });
      if (tool === "infographic") setResult({ kind: "infographic", info: r.info as Infographic });
    } catch {
      setResult(null);
      setError(t.aiError);
    }
  };

  const saveNote = async (title: string, body: string, kind: Note["kind"] = "guide") => {
    await addItem("notes", { subjectId: id, title, body, kind });
    setResult(null);
    setTab("notes");
  };

  const share = async (file: FileItem) => {
    try {
      await callApi("/api/library", { action: "share", fileId: file.id, course: course || subject?.code || subject?.name || "", courseName: subject?.name ?? "" });
      setShared(file.id);
      setResult(null);
    } catch {
      setError(t.aiError);
    }
  };

  // Files are private: each open asks the server for a link that works for one hour.
  const open = async (file: FileItem) => {
    // A file whose cloud copy was removed opens from this device, if it was uploaded here.
    if (file.device) {
      const blob = await getLocal(file.id);
      if (!blob) return setError(pl.device.notHere);
      const url = URL.createObjectURL(blob);
      if (!window.open(url, "_blank")) window.location.assign(url);
      return;
    }
    const win = window.open("", "_blank");
    try {
      const r = await callApi<{ url?: string; text?: string }>("/api/files", { action: "open", fileId: file.id });
      // Pasted text has no address: it opens as a plain text page made here.
      const url = r.url || URL.createObjectURL(new Blob([r.text ?? ""], { type: "text/plain;charset=utf-8" }));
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
    void dropLocal(file.id);
  };

  const tabs: { key: Tab; label: string; count?: number; icon: "file" | "note" | "cards" | "check" | "sparkle" }[] = [
    { key: "files", label: x.tabs.files, count: files.length, icon: "file" },
    { key: "sources", label: md.ws.title, icon: "sparkle" },
    { key: "notes", label: x.tabs.notes, count: notes.length, icon: "note" },
    { key: "cards", label: x.tabs.cards, count: cards.length, icon: "cards" },
    { key: "quizzes", label: t.myQuizzes, count: quizzes.length, icon: "check" },
  ];
  const cats = CATEGORIES.filter((c) => files.some((f) => f.category === c));
  const shown = cat === "all" ? files : files.filter((f) => f.category === cat);
  const tools: { tool: Tool | "record"; icon: "timer" | "map" | "note" | "cards" | "mic" | "globe" | "file" | "play" | "chart"; label: string; sub: string }[] = [
    { tool: "mock", icon: "timer", label: x.tools.mock, sub: x.tools.mockSub },
    { tool: "flashcards", icon: "cards", label: x.tools.flashcards, sub: x.tools.flashcardsSub },
    { tool: "mindmap", icon: "map", label: x.tools.mindmap, sub: x.tools.mindmapSub },
    { tool: "guide", icon: "note", label: x.tools.guide, sub: x.tools.guideSub },
    { tool: "cheatsheet", icon: "file", label: x.tools.cheatsheet, sub: x.tools.cheatsheetSub },
    { tool: "slides", icon: "play", label: x.tools.slides, sub: x.tools.slidesSub },
    { tool: "infographic", icon: "chart", label: x.tools.infographic, sub: x.tools.infographicSub },
    { tool: "translate", icon: "globe", label: x.tools.translate, sub: x.tools.translateSub },
    { tool: "record", icon: "mic", label: x.tools.record, sub: x.tools.recordSub },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-mute">
          <Link href="/subjects" className="text-acc underline underline-offset-2">
            {t.subjects}
          </Link>{" "}
          / {subject?.name}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="flex-1 text-3xl font-bold">{subject?.name ?? "…"}</h1>
          <Link className="btn btn-ghost" href={`/assistant?subject=${id}`}>
            <Icon name="sparkle" size={18} /> {x.askFiles}
          </Link>
          <AddLink subjectId={id} onDone={(m) => { setLinkMsg(m); setTab("files"); }} />
          <button className="btn btn-primary" onClick={() => input.current?.click()} disabled={!!status}>
            <Icon name="upload" size={18} /> {status || t.upload}
          </button>
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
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

      {subject?.sample && <SampleBanner />}

      {error && <p className="rounded-xl bg-bad-soft p-3 text-sm text-bad">{error}</p>}
      {linkMsg && <p className="alert alert-success" role="status">{linkMsg}</p>}

      <section className="flex flex-col gap-3" aria-label={x.tools.title}>
        <h2 className="t-h3">{x.tools.title}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-5">
          {tools.map((tl) => (
            <button
              key={tl.tool}
              className="card card-hover flex flex-col items-start gap-2 p-4 text-start"
              onClick={() => setResult(tl.tool === "record" ? { kind: "record" } : { kind: "pick", tool: tl.tool })}
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-acc-soft text-acc">
                <Icon name={tl.icon} size={20} />
              </span>
              <strong className="text-sm">{tl.label}</strong>
              <span className="text-xs text-mute">{tl.sub}</span>
            </button>
          ))}
        </div>
      </section>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === "files" && (
        <div className="flex flex-col gap-4">
          {cats.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {(["all", ...cats] as ("all" | Category)[]).map((c) => (
                <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1.5 text-sm ${cat === c ? "bg-acc text-acc-ink" : "border border-line bg-card"}`}>
                  {c === "all" ? t.all : catLabel(c)}
                </button>
              ))}
            </div>
          )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.length === 0 && <p className="text-sm text-mute">{t.noFiles}</p>}
          {shown.map((f) => (
            <div key={f.id} className="card card-hover flex flex-col gap-3 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded-xl bg-bg text-[11px] font-bold text-mute">
                  {f.source === "youtube" ? "YT" : f.source === "web" ? "WEB" : typeLabel(f.contentType)}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <button onClick={() => open(f)} className="truncate text-start font-semibold hover:text-acc" title={t.open}>
                    {f.name}
                  </button>
                  <span className="text-xs text-mute">{f.url ? hostOf(f.url) : f.source ? pl.links.pasted : `${(f.size / 1024 / 1024).toFixed(1)} MB${f.device ? ` · ${pl.device.badge}` : ""}`}{f.duration ? ` · ${fmt(md.audio.length, { m: Math.round(f.duration / 60) })}` : ""}</span>
                  {f.source === "youtube" && f.url && <NextPart file={f} subjectId={id} onDone={(m) => setLinkMsg(m)} />}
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
              {isAudio(f.contentType) ? <TranscribeFile file={f} subjectId={id} /> : (
              <div className="relative flex gap-2">
                <button className="btn btn-soft !min-h-9 flex-1 !px-3 text-xs" onClick={() => { setPages(""); void summarize(f, "medium"); }}>
                  {t.summarize}
                </button>
                <button className="btn btn-soft !min-h-9 flex-1 !px-3 text-xs" onClick={() => makeQuiz(f)} disabled={busyId === f.id}>
                  {busyId === f.id ? t.working : t.makeQuiz}
                </button>
                <button className="btn btn-ghost !min-h-9 !px-2" onClick={() => setMenu(menu === f.id ? "" : f.id)} aria-label={x.moreActions} aria-expanded={menu === f.id}>
                  <Icon name="more" size={16} />
                </button>
                {menu === f.id && (
                  <div className="absolute bottom-11 end-0 z-20 flex w-52 flex-col rounded-2xl border border-line bg-card p-1.5 shadow-lg" onMouseLeave={() => setMenu("")}>
                    {(["flashcards", "mindmap", "guide", "cheatsheet", "translate"] as Tool[]).map((tool) => (
                      <button key={tool} className="flex items-center gap-2 rounded-xl px-3 py-2 text-start text-sm hover:bg-bg" onClick={() => { setMenu(""); void runTool(tool, [f.id]); }}>
                        <Icon name={tool === "flashcards" ? "cards" : tool === "mindmap" ? "map" : tool === "translate" ? "globe" : tool === "cheatsheet" ? "file" : "note"} size={16} /> {x.tools[tool]}
                      </button>
                    ))}
                    {/* Sharing to the course library is hidden while the library is (owner's request). */}
                    {LIBRARY_ON && (
                      <button className="flex items-center gap-2 rounded-xl px-3 py-2 text-start text-sm hover:bg-bg" onClick={() => { setMenu(""); setCourse(subject?.code ?? ""); setResult({ kind: "share", file: f }); }}>
                        <Icon name="share" size={16} /> {shared === f.id ? x.library.shared : x.library.share}
                      </button>
                    )}
                  </div>
                )}
              </div>
              )}
            </div>
          ))}
        </div>
        </div>
      )}
      {tab === "sources" && <SourcesTab subjectId={id} subjectName={subject?.name} files={files} />}
      {tab === "notes" && <NotesTab subjectId={id} notes={notes} onTool={(tool, text) => runTool(tool, [], text)} />}
      {tab === "cards" && <CardsTab subjectId={id} cards={cards} />}
      {tab === "quizzes" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quizzes.length === 0 && <p className="text-sm text-mute">{t.noQuizzes}</p>}
          {quizzes.map((q) => (
            <button key={q.id} className="card card-hover flex flex-col gap-2 p-5 text-start" onClick={() => setQuiz(q)}>
              <strong className="flex items-center gap-2">
                {(q as Quiz & { mock?: boolean }).mock && <Icon name="timer" size={16} className="text-warm" />}
                {q.title}
              </strong>
              <span className="text-sm text-mute">
                {q.questions.length} {t.questions}
              </span>
            </button>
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
                onClick={() => summarize(summary.file, l, pages)}
              >
                {t[l]}
              </button>
            ))}
          </div>
          {summary.file.contentType === "application/pdf" && (
            <form className="mb-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void summarize(summary.file, summary.level, pages); }}>
              <label className="field min-w-0 flex-1">
                <span className="t-sm">{md.pdf.pages}</span>
                <input className="input" dir="ltr" value={pages} onChange={(e) => setPages(e.target.value)} placeholder={md.pdf.pagesHint} maxLength={60} />
              </label>
              <button className="btn btn-soft" disabled={!summary.text}>{t.summarize}</button>
            </form>
          )}
          {summary.text ? (
            <>
              <div className="mb-3 flex flex-wrap gap-2">
                <Speak text={summary.text} />
                <button className="btn btn-ghost btn-sm" onClick={() => { void saveNote(fmt(t.summaryOf, { name: summary.file.name }), summary.text!, "note"); setSummary(null); }}>
                  <Icon name="note" size={16} /> {x.saveAsNote}
                </button>
              </div>
              <Markdown>{summary.text}</Markdown>
              <AiNote />
            </>
          ) : (
            <p className="animate-pulse text-mute">{t.working}</p>
          )}
        </Modal>
      )}

      {quiz && (
        <Modal title={quiz.title} onClose={() => { setQuiz(null); setShareMsg(""); }}>
          {quiz.id && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button className="btn btn-soft btn-sm" onClick={() => void shareQuiz(quiz.id!)}><Icon name="share" size={16} />{md.share.button}</button>
              <button className="btn btn-soft btn-sm" onClick={() => void liveChallenge(quiz.id!)}><Icon name="award" size={16} />{pl.play.host}</button>
              {shareMsg && <span className="t-xs t-muted" role="status">{shareMsg}</span>}
            </div>
          )}
          <QuizView
            questions={quiz.questions}
            onCheck={(score, wrong) => void saveAttempt({ subjectId: id, title: quiz.title, score, total: quiz.questions.length, wrong })}
          />
        </Modal>
      )}

      {result && (
        <Modal
          title={
            result.kind === "pick" || result.kind === "busy"
              ? x.tools[result.tool]
              : result.kind === "guide"
                ? result.title
                : result.kind === "mindmap"
                  ? x.tools.mindmap
                  : result.kind === "flashcards"
                    ? x.tools.flashcards
                    : result.kind === "mock"
                      ? result.title
                      : result.kind === "slides"
                      ? result.deck.title
                      : result.kind === "infographic"
                      ? x.tools.infographic
                      : result.kind === "record"
                        ? x.tools.record
                        : x.library.share
          }
          onClose={() => setResult(null)}
        >
          {result.kind === "pick" && <FilePicker files={files} cta={x.tools.run} onPick={(ids) => runTool(result.tool, ids)} />}
          {result.kind === "busy" && <p className="animate-pulse py-10 text-center text-mute">{x.tools.working}</p>}
          {result.kind === "guide" && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <Speak text={result.text} />
                <button className="btn btn-ghost btn-sm" onClick={() => saveNote(result.title, result.text)}>
                  <Icon name="note" size={16} /> {x.saveAsNote}
                </button>
              </div>
              <Markdown>{result.text}</Markdown>
            </div>
          )}
          {result.kind === "mindmap" && (
            <div className="flex flex-col gap-4">
              <MindMap map={result.map} />
              <button className="btn btn-ghost self-start" onClick={() => saveNote(`${x.tools.mindmap}: ${result.map.title}`, mapToMarkdown(result.map))}>
                <Icon name="note" size={16} /> {x.saveAsNote}
              </button>
            </div>
          )}
          {result.kind === "flashcards" && (
            <div className="flex flex-col gap-3">
              {result.cards.map((c, i) => (
                <div key={i} className="rounded-xl border border-line p-3 text-sm">
                  <strong>{c.front}</strong>
                  <p className="text-mute">{c.back}</p>
                </div>
              ))}
              <button
                className="btn btn-primary sticky bottom-0"
                onClick={async () => {
                  await Promise.all(result.cards.map((c) => addItem("cards", newCard(id, c.front, c.back))));
                  setResult(null);
                  setTab("cards");
                }}
              >
                {x.cards.saveAll.replace("{n}", String(result.cards.length))}
              </button>
            </div>
          )}
          {result.kind === "slides" && (
            <div className="flex flex-col gap-3">
              <SlideDeck deck={result.deck} />
              <button className="btn btn-ghost self-start" onClick={() => saveNote(`${x.tools.slides}: ${result.deck.title}`, deckToMarkdown(result.deck))}>
                <Icon name="note" size={16} /> {x.saveAsNote}
              </button>
            </div>
          )}
          {result.kind === "infographic" && (
            <div className="flex flex-col gap-3">
              <InfographicView info={result.info} />
              <button className="btn btn-ghost self-start" onClick={() => saveNote(`${x.tools.infographic}: ${result.info.title}`, infoToMarkdown(result.info))}>
                <Icon name="note" size={16} /> {x.saveAsNote}
              </button>
            </div>
          )}
          {result.kind === "mock" && <MockExam subjectId={id} title={result.title} questions={result.questions} />}
          {result.kind === "record" && <Recorder subjectId={id} onDone={() => { setResult(null); setTab("notes"); }} />}
          {result.kind === "share" && (
            <div className="flex flex-col gap-3">
              <p className="t-sm text-mute">{x.library.shareHint}</p>
              <label className="field">
                <span className="field-label">{x.library.course}</span>
                <input className="input" dir="ltr" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="CS 101" />
              </label>
              <button className="btn btn-primary" disabled={course.trim().length < 2} onClick={() => share(result.file)}>
                <Icon name="share" size={16} /> {x.library.share}
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};
