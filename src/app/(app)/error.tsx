"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { reportError } from "@/components/ErrorReporter";

/** Shown in place of a student page that crashed; the error goes to the owner's error list. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => reportError(error.message || "page crashed", error.stack ?? error.digest ?? ""), [error]);
  return (
    <div className="card">
      <div className="state">
        <div className="state-icon bg-error-bg text-error"><Icon name="error" size={28} /></div>
        <h1 className="t-h3">{t.err.title}</h1>
        <p className="t-md t-muted max-w-sm">{t.err.sub}</p>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={reset}>{t.err.retry}</button>
          <Link href="/dashboard" className="btn btn-ghost">{t.err.home}</Link>
        </div>
      </div>
    </div>
  );
}
