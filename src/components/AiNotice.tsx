"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { useAiQuota } from "@/lib/quota";
import { DAILY_AI_LIMIT, NEW_ACCOUNT_LIMIT } from "@/lib/limits";
import { Icon } from "@/components/Icon";

/** Says plainly why an AI request did not run: the student's daily limit, or the AI service is busy for everyone. */
export function AiNotice() {
  const { t, fmt } = useI18n();
  const quota = useAiQuota();
  const [kind, setKind] = useState<"limit" | "busy" | null>(null);

  useEffect(() => {
    const on = (e: Event) => setKind((e as CustomEvent<"limit" | "busy">).detail);
    window.addEventListener("ai-notice", on);
    return () => window.removeEventListener("ai-notice", on);
  }, []);
  useEffect(() => {
    if (!kind) return;
    const id = setTimeout(() => setKind(null), 15_000);
    return () => clearTimeout(id);
  }, [kind]);

  if (!kind) return null;
  const isNew = quota.limit === NEW_ACCOUNT_LIMIT && quota.limit < DAILY_AI_LIMIT.free;
  return (
    <div className="fixed inset-x-0 top-3 z-50 flex justify-center px-3" role="alert">
      <div className="alert alert-warning card max-w-md items-start shadow-lg">
        <Icon name="alert" size={18} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{kind === "limit" ? t.aiN.limitTitle : t.aiN.busyTitle}</p>
          <p className="t-sm mt-1">
            {kind === "limit" ? fmt(t.aiN.limitBody, { n: quota.limit }) : t.aiN.busyBody}
            {kind === "limit" && isNew && <> {t.aiN.newNote}</>}
          </p>
        </div>
        <button className="btn btn-text btn-icon !min-h-8 !w-8" onClick={() => setKind(null)} aria-label={t.ann.dismiss}>
          <Icon name="x" size={16} />
        </button>
      </div>
    </div>
  );
}
