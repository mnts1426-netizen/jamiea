"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon, type IconName } from "@/components/Icon";
import { callApi, useCol, type FeynmanAttempt, type FeynmanFeedback, type FileItem, type Subject } from "@/lib/data";

const MIN = 40;
const MAX = 6000;
type Audience = FeynmanAttempt["audience"];

/** Green from 80, amber from 50, red below. */
const tone = (score: number) => (score >= 80 ? "success" : score >= 50 ? "warning" : "error");

export default function FeynmanPage() {
  const { t, fmt, locale } = useI18n();
  const F = t.fey;
  const subjects = useCol<Subject>("subjects").items;
  const files = useCol<FileItem>("files").items;
  const history = useCol<FeynmanAttempt>("feynman");

  const [topic, setTopic] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [fileId, setFileId] = useState("");
  const [audience, setAudience] = useState<Audience>("friend");
  const [explanation, setExplanation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ topic: string; feedback: FeynmanFeedback } | null>(null);

  const subjectFiles = useMemo(
    () => files.filter((f) => (!subjectId || f.subjectId === subjectId) && /pdf|image|text|officedocument/.test(f.contentType)),
    [files, subjectId],
  );
  const len = explanation.trim().length;
  const canCheck = topic.trim().length >= 2 && len >= MIN && !busy;

  const check = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await callApi<{ feedback: FeynmanFeedback }>("/api/ai/feynman", {
        topic: topic.trim(), explanation: explanation.trim(), audience, locale,
        subjectId: subjectId || undefined, fileId: fileId || undefined,
      });
      setResult({ topic: topic.trim(), feedback: r.feedback });
      requestAnimationFrame(() => document.getElementById("fey-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      const msg = String((e as Error).message);
      setError(/daily limit/.test(msg) ? F.limit : /busy/.test(msg) ? F.busy : t.aiError);
    } finally {
      setBusy(false);
    }
  };

  const open = (a: FeynmanAttempt) => {
    setTopic(a.topic);
    setAudience(a.audience);
    setSubjectId(a.subjectId ?? "");
    setFileId(a.fileId ?? "");
    setExplanation(a.explanation);
    setResult({ topic: a.topic, feedback: a.feedback });
    requestAnimationFrame(() => document.getElementById("fey-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="t-h1">{F.title}</h1>
        <p className="t-md t-muted mt-1 max-w-2xl">{F.sub}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <section className="card flex flex-col gap-4 p-5">
          <label className="field">
            <span>{F.topic}</span>
            <input className="input" value={topic} maxLength={200} placeholder={F.topicPlaceholder} onChange={(e) => setTopic(e.target.value)} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field">
              <span>{F.subject}</span>
              <select className="input" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setFileId(""); }}>
                <option value="">{F.noSubject}</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>{F.file}</span>
              <select className="input" value={fileId} onChange={(e) => setFileId(e.target.value)}>
                <option value="">{F.noFile}</option>
                {subjectFiles.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
          </div>
          <p className="t-xs t-muted -mt-2">{F.fileHint}</p>

          <div className="flex flex-col gap-2">
            <span className="t-sm font-medium">{F.audience}</span>
            <div className="tabs flex-wrap self-start" role="radiogroup" aria-label={F.audience}>
              {(Object.keys(F.audiences) as Audience[]).map((k) => (
                <button key={k} className="tab" role="radio" aria-checked={audience === k} onClick={() => setAudience(k)}>{F.audiences[k]}</button>
              ))}
            </div>
          </div>

          <label className="field">
            <span>{F.explain}</span>
            <textarea
              className="input min-h-56"
              value={explanation}
              maxLength={MAX}
              placeholder={F.explainPlaceholder}
              onChange={(e) => setExplanation(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="t-xs t-muted tabular-nums">{len < MIN ? fmt(F.minChars, { n: MIN }) : fmt(F.chars, { n: len })}</span>
            <button className="btn btn-primary" disabled={!canCheck} onClick={check}>
              {busy ? <span className="spinner" aria-hidden /> : <Icon name="sparkle" size={18} />}
              {busy ? F.checking : F.check}
            </button>
          </div>
          {error && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{error}</div>}
        </section>

        <aside className="flex flex-col gap-3">
          <div className="card flex flex-col gap-3 p-5">
            {[F.tip1, F.tip2, F.tip3].map((tip, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft t-sm font-semibold text-primary">{i + 1}</span>
                <span className="t-sm">{tip}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {result && <Result topic={result.topic} f={result.feedback} onAgain={() => document.querySelector("textarea")?.focus()} onNew={() => { setResult(null); setTopic(""); setExplanation(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}

      <section className="flex flex-col gap-3">
        <h2 className="t-h3">{F.history}</h2>
        {!history.ready ? (
          <div className="card flex flex-col gap-3 p-5"><div className="skeleton h-4 w-48" /><div className="skeleton h-4 w-32" /></div>
        ) : history.items.length === 0 ? (
          <div className="card"><div className="state"><div className="state-icon bg-primary-soft text-primary"><Icon name="edit" size={28} /></div><p className="t-md t-muted max-w-sm">{F.emptyHistory}</p></div></div>
        ) : (
          <div className="card divide-y divide-border">
            {history.items.slice(0, 20).map((a) => (
              <button key={a.id} onClick={() => open(a)} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-start hover:bg-surface-2">
                <span className="min-w-0">
                  <span className="t-md block truncate font-medium">{a.topic}</span>
                  <span className="t-xs t-muted">{F.audiences[a.audience]}</span>
                </span>
                <span className={`badge badge-${tone(a.feedback.score)} tabular-nums`}>{a.feedback.score}%</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Result({ topic, f, onAgain, onNew }: { topic: string; f: FeynmanFeedback; onAgain: () => void; onNew: () => void }) {
  const { t } = useI18n();
  const F = t.fey;
  return (
    <section id="fey-result" className="flex scroll-mt-6 flex-col gap-4" aria-live="polite">
      <div className="card flex flex-wrap items-center gap-5 p-5">
        <ScoreRing score={f.score} label={F.score} />
        <div className="min-w-0 flex-1">
          <p className="t-sm t-muted">{topic}</p>
          <p className="t-lg mt-1">{f.verdict}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-soft" onClick={onAgain}><Icon name="edit" size={18} />{F.again}</button>
          <button className="btn btn-ghost" onClick={onNew}>{F.newTopic}</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <List icon="success" cls="text-success" title={F.correct} items={f.correct} />
        <List icon="alert" cls="text-warning" title={F.gaps} items={f.gaps} />
      </div>

      {f.mistakes.length > 0 && (
        <div className="card flex flex-col gap-3 p-5">
          <h3 className="t-md flex items-center gap-2 font-semibold"><Icon name="error" size={18} className="text-error" />{F.mistakes}</h3>
          {f.mistakes.map((m, i) => (
            <div key={i} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-2">
              <p className="t-sm"><span className="badge badge-error me-2">{F.youSaid}</span>{m.said}</p>
              <p className="t-sm"><span className="badge badge-success me-2">{F.fix}</span>{m.fix}</p>
            </div>
          ))}
        </div>
      )}

      {f.jargon.length > 0 && (
        <div className="card flex flex-col gap-3 p-5">
          <h3 className="t-md flex items-center gap-2 font-semibold"><Icon name="help" size={18} className="text-info" />{F.jargon}</h3>
          <div className="flex flex-wrap gap-2">{f.jargon.map((j, i) => <span key={i} className="badge badge-info">{j}</span>)}</div>
        </div>
      )}

      <div className="card flex flex-col gap-2 border-s-4 border-s-primary p-5">
        <h3 className="t-md flex items-center gap-2 font-semibold"><Icon name="sparkle" size={18} className="text-primary" />{F.simpler}</h3>
        <p className="t-md whitespace-pre-line leading-relaxed">{f.simpler}</p>
      </div>

      {f.questions.length > 0 && (
        <div className="card flex flex-col gap-3 p-5">
          <h3 className="t-md flex items-center gap-2 font-semibold"><Icon name="help" size={18} className="text-primary" />{F.questions}</h3>
          <ol className="flex list-decimal flex-col gap-2 ps-5">{f.questions.map((q, i) => <li key={i} className="t-md">{q}</li>)}</ol>
        </div>
      )}
    </section>
  );
}

function List({ icon, cls, title, items }: { icon: IconName; cls: string; title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="card flex flex-col gap-3 p-5">
      <h3 className="t-md flex items-center gap-2 font-semibold"><Icon name={icon} size={18} className={cls} />{title}</h3>
      <ul className="flex flex-col gap-2">
        {items.map((x, i) => <li key={i} className="t-md flex gap-2"><span className={`mt-2 size-1.5 shrink-0 rounded-full bg-current ${cls}`} />{x}</li>)}
      </ul>
    </div>
  );
}

function ScoreRing({ score, label }: { score: number; label: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid size-24 shrink-0 place-items-center" role="img" aria-label={`${label}: ${score}%`}>
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={`var(--${tone(score)})`} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <span className="t-h3 tabular-nums">{score}%</span>
    </div>
  );
}
