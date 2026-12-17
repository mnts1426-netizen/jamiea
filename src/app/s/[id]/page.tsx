"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Icon } from "@/components/Icon";
import { QuizRunner } from "@/components/QuizRunner";
import { FlashDeck, type DeckCard } from "@/components/FlashDeck";
import { AiNote } from "@/components/TrustGate";
import { useMd } from "@/lib/dictionary-media";
import { usePlay } from "@/lib/dictionary-play";
import type { QuizQuestion } from "@/lib/data";

type Shared = { kind: "quiz"; title: string; questions: QuizQuestion[] } | { kind: "cards"; title: string; cards: DeckCard[] };

/** A quiz or a deck of flashcards a student shared by link: anyone can use it, no account needed. */
export default function SharedPage() {
  return (
    <Suspense>
      <SharedView />
    </Suspense>
  );
}

function SharedView() {
  const { id } = useParams<{ id: string }>();
  const { t, fmt, locale, setLocale } = useI18n();
  const S = useMd().share;
  const P = usePlay().shared;
  const [item, setItem] = useState<Shared | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">("loading");
  const [started, setStarted] = useState(false);
  const [note, setNote] = useState("");
  const [knew, setKnew] = useState(0);

  useEffect(() => {
    let live = true;
    fetch(`/api/share/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!live) return;
        if (res.status === 404) return setState("missing");
        if (!res.ok) return setState("error");
        setItem(await res.json());
        setState("ok");
      })
      .catch(() => live && setState("error"));
    return () => { live = false; };
  }, [id]);

  const count = item ? (item.kind === "quiz" ? item.questions.length : item.cards.length) : 0;
  const challenge = async (score: number) => {
    if (!item) return;
    const url = window.location.href;
    const text = fmt(P.challengeText, { s: score, t: count, title: item.title });
    try {
      if (navigator.share) await navigator.share({ title: item.title, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setNote(P.copied);
      }
    } catch {}
  };
  const challengeBtn = (score: number) => (
    <button className="btn btn-primary" onClick={() => void challenge(score)}><Icon name="share" size={18} /> {P.challenge}</button>
  );

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-md bg-primary font-bold text-on-primary">م</span>
            <strong className="t-md">{t.appName}</strong>
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <button className="btn btn-ghost btn-icon" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} aria-label={t.language} title={t.language}>
              <Icon name="globe" size={18} />
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8">
        {state === "loading" && (
          <div className="card flex flex-col gap-3 p-6"><div className="skeleton h-5 w-32" /><div className="skeleton h-8 w-2/3" /><div className="skeleton h-5 w-full" /><div className="skeleton h-12 w-40" /></div>
        )}
        {(state === "missing" || state === "error") && (
          <div className="card"><div className="state"><Icon name="alert" size={28} /><p className="t-md">{state === "missing" ? S.notFound : t.aiError}</p></div></div>
        )}
        {state === "ok" && item && !started && (
          <section className="card share-hero flex flex-col gap-4 p-6 sm:p-8">
            <span className="badge badge-primary inline-flex self-start">
              <Icon name={item.kind === "quiz" ? "check" : "cards"} size={14} /> {fmt(item.kind === "quiz" ? P.quizBadge : P.cardsBadge, { n: count })}
            </span>
            <div>
              <p className="t-sm t-muted">{fmt(P.from, { app: t.appName })}</p>
              <h1 className="t-h1 mt-1">{item.title}</h1>
              <p className="t-md t-muted mt-2">{item.kind === "quiz" ? P.quizSub : P.cardsSub}</p>
            </div>
            <ul className="flex flex-wrap gap-2">
              <li className="badge badge-neutral inline-flex"><Icon name="clock" size={14} /> {fmt(P.minutes, { n: Math.max(1, Math.round(count * (item.kind === "quiz" ? 0.5 : 0.25))) })}</li>
              <li className="badge badge-neutral inline-flex"><Icon name="user" size={14} /> {P.noAccount}</li>
              <li className="badge badge-neutral inline-flex"><Icon name="target" size={14} /> {P.instant}</li>
            </ul>
            <button className="btn btn-lg btn-primary self-start" onClick={() => setStarted(true)} disabled={!count}>
              <Icon name="play" size={18} /> {P.start}
            </button>
          </section>
        )}
        {state === "ok" && item && started && (
          <section className="card flex flex-col gap-4 p-5 sm:p-6">
            <p className="t-sm t-muted">{item.title}</p>
            {item.kind === "quiz" ? (
              <QuizRunner questions={item.questions} extra={challengeBtn} />
            ) : (
              <FlashDeck cards={item.cards} onDone={(k) => setKnew(k)} extra={challengeBtn(knew)} />
            )}
            {note && <p className="t-sm t-muted text-center" role="status">{note}</p>}
            <AiNote />
          </section>
        )}
        <section className="card land-cta flex flex-col gap-4 p-6">
          <h2 className="t-h3">{P.ctaTitle}</h2>
          <ul className="flex flex-col gap-2">
            {P.ctaPoints.map((p) => (
              <li key={p} className="t-md flex items-start gap-2"><Icon name="check" size={18} className="mt-1 shrink-0" /> {p}</li>
            ))}
          </ul>
          <Link href="/login" className="btn btn-lg land-cta-btn self-start">{P.ctaBtn}</Link>
        </section>
      </main>
    </div>
  );
}
