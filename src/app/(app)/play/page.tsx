"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/ui";
import { useI18n } from "@/components/Providers";
import { useCol, type Quiz } from "@/lib/data";
import { usePlay } from "@/lib/dictionary-play";
import { roomCall } from "@/lib/rooms";

/** Join a live challenge by its code, or start one from your own quizzes. */
export default function PlayPage() {
  const P = usePlay().play;
  const { fmt } = useI18n();
  const router = useRouter();
  const quizzes = useCol<Quiz>("quizzes");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const host = async (quizId: string) => {
    setBusy(quizId);
    setError("");
    try {
      const r = await roomCall<{ code: string; now: number }>({ action: "create", quizId });
      router.push(`/play/${r.code}`);
    } catch {
      setError(P.error);
      setBusy("");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={P.title} sub={P.sub} icon="award" />
      <form
        className="card flex flex-wrap items-end gap-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (/^\d{6}$/.test(code)) router.push(`/play/${code}`);
        }}
      >
        <h2 className="t-h3 w-full">{P.joinTitle}</h2>
        <label className="field min-w-48 flex-1">
          <span className="field-label">{P.codeLabel}</span>
          <input
            className="input text-center text-2xl tracking-[0.4em]"
            inputMode="numeric"
            autoComplete="off"
            dir="ltr"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          />
        </label>
        <button className="btn btn-primary btn-lg" disabled={code.length !== 6}><Icon name="play" size={18} /> {P.join}</button>
      </form>
      <section className="card flex flex-col gap-3 p-5">
        <div>
          <h2 className="t-h3">{P.hostTitle}</h2>
          <p className="t-sm t-muted">{P.hostSub}</p>
        </div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {!quizzes.ready ? (
          <div className="flex flex-col gap-2"><div className="skeleton h-14" /><div className="skeleton h-14" /></div>
        ) : quizzes.items.length === 0 ? (
          <Empty icon="check" title={P.noQuizzes} />
        ) : (
          <ul className="flex flex-col gap-2">
            {quizzes.items.map((q) => (
              <li key={q.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                <div className="min-w-0 flex-1">
                  <strong className="t-md block truncate">{q.title}</strong>
                  <span className="t-xs t-muted">{fmt(P.questionsN, { n: q.questions?.length ?? 0 })}</span>
                </div>
                <button className="btn btn-soft" disabled={!!busy} onClick={() => void host(q.id)}>
                  {busy === q.id ? <span className="spinner" /> : <Icon name="award" size={16} />} {P.host}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
