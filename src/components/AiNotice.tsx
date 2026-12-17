"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/Providers";
import { useP, useUntil } from "@/lib/dictionary-plans";
import { Icon } from "@/components/Icon";

type Notice = { kind: "limit" | "busy"; reason?: string; resetAt?: number | null; limit?: number };

/** Says plainly why an AI request did not run: which of the student's limits was reached and when it refreshes,
    or that the AI service is busy for everyone. */
export function AiNotice() {
  const { t } = useI18n();
  const P = useP();
  const until = useUntil();
  const [n, setN] = useState<Notice | null>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<Notice | "limit" | "busy">).detail;
      setN(typeof d === "string" ? { kind: d } : d);
    };
    window.addEventListener("ai-notice", on);
    return () => window.removeEventListener("ai-notice", on);
  }, []);
  useEffect(() => {
    if (!n) return;
    const id = setTimeout(() => setN(null), 20_000);
    return () => clearTimeout(id);
  }, [n]);

  if (!n) return null;
  const time = until(n.resetAt);
  const L = P.limit;
  const [title, body] =
    n.kind === "busy"
      ? [t.aiN.busyTitle, t.aiN.busyBody]
      : n.reason === "week"
        ? [L.week, L.weekBody.replace("{time}", time)]
        : n.reason === "audio"
          ? [L.audio, L.audioBody.replace("{time}", time)]
          : n.reason === "burst"
            ? [L.burst, L.burstBody.replace("{time}", time)]
          : n.reason === "storage"
            ? [L.storage, L.storageBody.replace("{t}", n.limit ? `${n.limit} MB` : "")]
            : [L.window, L.windowBody.replace("{time}", time)];
  return (
    <div className="safe-top fixed inset-x-0 top-3 z-50 flex justify-center px-3" role="alert">
      <div className="alert alert-warning card max-w-md items-start shadow-lg">
        <Icon name="alert" size={18} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          <p className="t-sm mt-1">{body}</p>
          {n.kind === "limit" && n.reason === "week" && (
            <Link href="/usage#borrow" className="btn btn-soft btn-sm mt-2" onClick={() => setN(null)}>{L.borrowNow}</Link>
          )}
          {n.kind === "limit" && (
            <Link href="/usage" className="link t-sm mt-1 ms-2 inline-block" onClick={() => setN(null)}>{L.details}</Link>
          )}
        </div>
        <button className="btn btn-text btn-icon !min-h-8 !w-8" onClick={() => setN(null)} aria-label={t.ann.dismiss}>
          <Icon name="x" size={16} />
        </button>
      </div>
    </div>
  );
}
