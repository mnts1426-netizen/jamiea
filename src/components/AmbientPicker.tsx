"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { AMBIENT_KINDS, ambientState, playAmbient, setAmbientVolume, type AmbientKind } from "@/lib/ambient";

/** Chips to pick a background sound, plus a volume slider while one plays. */
export function AmbientPicker({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const [kind, setKind] = useState<AmbientKind | null>(null);
  const [vol, setVol] = useState(0.5);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const s = ambientState();
    setKind(s.kind);
    setVol(s.volume);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const pick = (k: AmbientKind) => {
    const next = kind === k ? null : k;
    playAmbient(next);
    setKind(next);
  };

  return (
    <div className="flex w-full flex-col gap-2">
      {!compact && <span className="t-xs t-muted">{t.ambientTitle}</span>}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.ambientTitle}>
        {AMBIENT_KINDS.map((k) => (
          <button
            key={k}
            className={`btn btn-sm ${kind === k ? "btn-primary" : "btn-ghost"}`}
            aria-pressed={kind === k}
            onClick={() => pick(k)}
          >
            {t.ambient[k]}
          </button>
        ))}
      </div>
      {kind && (
        <label className="flex items-center gap-3 t-xs t-muted">
          {t.volume}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={vol}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVol(v);
              setAmbientVolume(v);
            }}
            className="flex-1 accent-[var(--primary)]"
          />
        </label>
      )}
    </div>
  );
}
