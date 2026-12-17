"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Markdown } from "@/components/Markdown";
import { Bar, Empty, PageHeader, Section, Stat, Tabs } from "@/components/ui";
import { callAI, updateItem, useCol, type Subject } from "@/lib/data";
import { dayKey, schedule, type Attempt, type Card, type Rating } from "@/lib/study";
import { bump } from "@/lib/activity";
import { useX } from "@/lib/dictionary-extra";
import { MathText } from "@/components/Markdown";

export default function ReviewPage() {
  return (
    <Suspense>
      <Review />
    </Suspense>
  );
}

function Review() {
  const x = useX();
  const params = useSearchParams();
  const [tab, setTab] = useState<"cards" | "weak">("cards");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={x.nav.review} sub={x.review.sub} icon="cards" />
      <Tabs
        tabs={[
          { key: "cards", label: x.review.cardsTab, icon: "cards" },
          { key: "weak", label: x.review.weakTab, icon: "target" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "cards" ? <CardsReview initialSubject={params.get("subject") ?? ""} /> : <Weakness />}
    </div>
  );
}

function CardsReview({ initialSubject }: { initialSubject: string }) {
  const x = useX();
  const subjects = useCol<Subject>("subjects").items;
  const all = useCol<Card>("cards").items;
  const [subject, setSubject] = useState(initialSubject);
  const [flipped, setFlipped] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const [skipped, setSkipped] = useState<string[]>([]);
  const today = dayKey();
  const due = useMemo(
    () => all.filter((c) => c.due <= today && (!subject || c.subjectId === subject) && !skipped.includes(c.id)).sort((a, b) => a.due.localeCompare(b.due)),
    [all, today, subject, skipped],
  );
  const card = due[0];
  const name = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const learned = all.filter((c) => c.interval >= 21).length;

  const rate = async (r: Rating) => {
    if (!card) return;
    setFlipped(false);
    setSkipped((s) => [...s, card.id]);
    setDoneCount((n) => n + 1);
    bump("cards");
    await updateItem("cards", card.id, schedule(card, r, today));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={x.review.dueToday} value={all.filter((c) => c.due <= today).length} tone="warm" />
        <Stat label={x.review.doneNow} value={doneCount} tone="ok" />
        <Stat label={x.review.learned} value={learned} hint={x.review.learnedHint} />
        <Stat label={x.review.totalCards} value={all.length} />
      </div>
      <label className="field max-w-xs">
        <span className="field-label">{x.review.filter}</span>
        <select className="input" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">{x.review.allSubjects}</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>

      {!card ? (
        <Empty icon="success" title={all.length ? x.review.allDone : x.review.noCards} sub={all.length ? x.review.allDoneSub : x.review.noCardsSub}>
          <Link href="/subjects" className="btn btn-soft">
            {x.review.toSubjects}
          </Link>
        </Empty>
      ) : (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <div className="flex items-center justify-between t-sm text-mute">
            <span>{name(card.subjectId)}</span>
            <span>{x.review.left.replace("{n}", String(due.length))}</span>
          </div>
          <button
            className="card flex min-h-72 flex-col items-center justify-center gap-4 p-8 text-center transition-transform"
            onClick={() => setFlipped(!flipped)}
            aria-label={x.review.flip}
          >
            <span className="t-xs font-semibold text-mute">{flipped ? x.cards.back : x.cards.front}</span>
            <strong className="t-h2"><MathText>{flipped ? card.back : card.front}</MathText></strong>
            {!flipped && <span className="t-sm text-acc">{x.review.tapToFlip}</span>}
          </button>
          {flipped ? (
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  [0, x.review.again, "btn-danger"],
                  [1, x.review.hard, "btn-ghost"],
                  [2, x.review.good, "btn-soft"],
                  [3, x.review.easy, "btn-primary"],
                ] as [Rating, string, string][]
              ).map(([r, label, cls]) => (
                <button key={r} className={`btn ${cls} flex-col !gap-0 py-2`} onClick={() => rate(r)}>
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <button className="btn btn-primary btn-lg" onClick={() => setFlipped(true)}>
              {x.review.show}
            </button>
          )}
          <p className="text-center t-xs text-mute">{x.review.howItWorks}</p>
        </div>
      )}
    </div>
  );
}

function Weakness() {
  const x = useX();
  const { t, locale } = useI18n();
  const subjects = useCol<Subject>("subjects").items;
  const attempts = useCol<Attempt>("attempts").items;
  const [report, setReport] = useState<{ subjectId: string; text: string } | null>(null);
  const [busy, setBusy] = useState("");

  const bySubject = subjects
    .map((s) => {
      const a = attempts.filter((x) => x.subjectId === s.id);
      const score = a.reduce((n, x) => n + x.score, 0);
      const total = a.reduce((n, x) => n + x.total, 0);
      return { s, count: a.length, pct: total ? Math.round((score / total) * 100) : null };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0));

  const analyse = async (subjectId: string) => {
    setBusy(subjectId);
    try {
      const r = await callAI<{ report: string }>("study", { mode: "weakness", subjectId, locale });
      setReport({ subjectId, text: r.report || x.review.noWrong });
    } catch {
      setReport({ subjectId, text: t.aiError });
    } finally {
      setBusy("");
    }
  };

  if (!bySubject.length) return <Empty icon="target" title={x.review.noAttempts} sub={x.review.noAttemptsSub} />;

  return (
    <div className="flex flex-col gap-6">
      <Section title={x.review.scores} icon="chart">
        <div className="flex flex-col gap-3">
          {bySubject.map(({ s, count, pct }) => (
            <div key={s.id} className="card flex flex-wrap items-center gap-4 p-4">
              <div className="flex min-w-40 flex-1 flex-col gap-2">
                <div className="flex justify-between text-sm">
                  <strong>{s.name}</strong>
                  <span className="text-mute">
                    {pct}% · {x.review.attempts.replace("{n}", String(count))}
                  </span>
                </div>
                <Bar value={pct ?? 0} max={100} tone={(pct ?? 0) >= 80 ? "ok" : (pct ?? 0) >= 60 ? "warm" : "bad"} label={s.name} />
              </div>
              <button className="btn btn-soft btn-sm" onClick={() => analyse(s.id)} disabled={!!busy}>
                <Icon name="sparkle" size={16} /> {busy === s.id ? t.working : x.review.analyse}
              </button>
            </div>
          ))}
        </div>
      </Section>
      {report && (
        <div className="card p-5">
          <Markdown>{report.text}</Markdown>
        </div>
      )}
    </div>
  );
}
