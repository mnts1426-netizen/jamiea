"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { useI18n } from "@/components/Providers";
import { useX } from "@/lib/dictionary-extra";
import { addSample, removeSample } from "@/lib/sample";

/** Adds the sample subject and opens it. */
export function TrySample({ className = "btn btn-soft" }: { className?: string }) {
  const x = useX().sample;
  const { locale } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        className={className}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(false);
          try {
            router.push(`/subjects/${await addSample(locale)}`);
          } catch {
            setError(true);
            setBusy(false);
          }
        }}
      >
        <Icon name="sparkle" size={18} />
        {busy ? x.adding : x.try}
      </button>
      <span className="t-xs text-mute max-w-sm text-center">{x.tryHint}</span>
      {error && <span className="t-xs text-bad" role="alert">{x.error}</span>}
    </div>
  );
}

/** Shown on the sample subject's page: what it is, and a button to remove it. */
export function SampleBanner() {
  const x = useX().sample;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div className="card flex flex-wrap items-center gap-3 border-acc bg-acc-soft p-4" role="note">
      <Icon name="sparkle" size={20} className="text-acc" />
      <span className="flex-1 text-sm">{x.banner}</span>
      <button
        className="btn btn-ghost btn-sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(false);
          try {
            await removeSample(() => router.replace("/subjects"));
          } catch {
            setError(true);
            setBusy(false);
          }
        }}
      >
        <Icon name="trash" size={16} />
        {busy ? x.removing : x.remove}
      </button>
      {error && <span className="t-xs text-bad w-full" role="alert">{x.error}</span>}
    </div>
  );
}
