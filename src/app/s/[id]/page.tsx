"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Icon } from "@/components/Icon";
import { QuizView } from "@/components/QuizView";
import { AiNote } from "@/components/TrustGate";
import { useMd } from "@/lib/dictionary-media";
import type { QuizQuestion } from "@/lib/data";

/** A quiz a student shared by link: anyone can take it, no account needed. */
export default function SharedQuizPage() {
  return (
    <Suspense>
      <SharedQuiz />
    </Suspense>
  );
}

function SharedQuiz() {
  const { id } = useParams<{ id: string }>();
  const { t, fmt, locale, setLocale } = useI18n();
  const S = useMd().share;
  const [quiz, setQuiz] = useState<{ title: string; questions: QuizQuestion[] } | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">("loading");

  useEffect(() => {
    let live = true;
    fetch(`/api/share/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!live) return;
        if (res.status === 404) return setState("missing");
        if (!res.ok) return setState("error");
        setQuiz(await res.json());
        setState("ok");
      })
      .catch(() => live && setState("error"));
    return () => { live = false; };
  }, [id]);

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
          <div className="card flex flex-col gap-3 p-5"><div className="skeleton h-6 w-1/2" /><div className="skeleton h-5 w-full" /><div className="skeleton h-5 w-4/5" /></div>
        )}
        {(state === "missing" || state === "error") && (
          <div className="card"><div className="state"><Icon name="alert" size={28} /><p className="t-md">{state === "missing" ? S.notFound : t.aiError}</p></div></div>
        )}
        {state === "ok" && quiz && (
          <>
            <div>
              <p className="t-sm t-muted">{fmt(S.shared, { app: t.appName })}</p>
              <h1 className="t-h1 mt-1">{quiz.title}</h1>
            </div>
            <div className="card p-5">
              <QuizView questions={quiz.questions} />
              <AiNote />
            </div>
          </>
        )}
        <div className="card flex flex-wrap items-center gap-3 p-5">
          <Icon name="sparkle" size={20} className="text-primary" />
          <p className="t-md min-w-0 flex-1">{S.cta}</p>
          <Link href="/login" className="btn btn-primary">{S.ctaBtn}</Link>
        </div>
      </main>
    </div>
  );
}
