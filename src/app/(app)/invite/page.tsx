"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { PageHeader, Stat } from "@/components/ui";
import { useI18n } from "@/components/Providers";
import { callApi } from "@/lib/data";
import { usePlay } from "@/lib/dictionary-play";

type Mine = { code: string; signups: number; paid: number; days: number; perFriend: number };

/** The student's invite link and what it has earned them. */
export default function InvitePage() {
  const I = usePlay().invite;
  const { fmt, t } = useI18n();
  const [mine, setMine] = useState<Mine | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    callApi<Mine>("/api/referral", { action: "mine" }).then(setMine, () => setError(true));
  }, []);

  const link = mine ? `${window.location.origin}/?ref=${mine.code}` : "";
  const copy = async () => {
    await navigator.clipboard.writeText(link).catch(() => undefined);
    setCopied(true);
  };
  const share = async () => {
    const text = fmt(I.shareText, { app: t.appName });
    if (navigator.share) await navigator.share({ text, url: link }).catch(() => undefined);
    else void copy();
  };

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <PageHeader title={I.title} sub={fmt(I.sub, { n: mine?.perFriend ?? 7 })} icon="users" />
      {error ? (
        <div className="alert alert-error" role="alert">{I.error}</div>
      ) : !mine ? (
        <div className="card flex flex-col gap-3 p-5"><div className="skeleton h-5 w-24" /><div className="skeleton h-12 w-full" /></div>
      ) : (
        <>
          <section className="card share-hero flex flex-col gap-3 p-5">
            <span className="field-label">{I.link}</span>
            <div className="flex flex-wrap gap-2">
              <input className="input min-w-0 flex-1" dir="ltr" readOnly value={link} onFocus={(e) => e.target.select()} aria-label={I.link} />
              <button className="btn btn-ghost" onClick={() => void copy()}><Icon name="copy" size={16} /> {copied ? I.copied : I.copy}</button>
              <button className="btn btn-primary" onClick={() => void share()}><Icon name="share" size={16} /> {I.share}</button>
            </div>
          </section>
          <div className="grid grid-cols-3 gap-3">
            <Stat label={I.signups} value={mine.signups} />
            <Stat label={I.paid} value={mine.paid} tone="ok" />
            <Stat label={I.days} value={mine.days} tone="warm" />
          </div>
          <section className="card flex flex-col gap-3 p-5">
            <h2 className="t-h3">{I.how}</h2>
            <ol className="flex flex-col gap-2">
              {I.steps.map((s, k) => (
                <li key={k} className="t-md flex items-start gap-3"><span className="opt-key shrink-0">{k + 1}</span> {s}</li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
