"use client";

import { usePref } from "@/lib/prefs";
import { useJoy } from "@/lib/dictionary-joy";
import { celebrate, JOY_DEFAULT, type JoySettings } from "@/lib/celebrate";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useI18n, useTheme } from "@/components/Providers";
import { ThemePicker } from "@/components/ThemeToggle";
import { Icon } from "@/components/Icon";
import {
  ACCENTS, BACKGROUNDS, DEFAULT_LOOK, FONTS, PRESETS, RADII, SCALES, SURFACES,
  loadFont, useAppearance, type Look, type PresetKey,
} from "@/components/Appearance";

const FONT_NAMES: Record<Look["font"], string> = {
  plex: "IBM Plex", readex: "Readex Pro", tajawal: "Tajawal", cairo: "Cairo", almarai: "Almarai", kufi: "Noto Kufi", rubik: "Rubik",
};
const FONT_FAMILY: Record<Look["font"], string> = {
  plex: "IBM Plex Sans Arabic", readex: "Readex Pro", tajawal: "Tajawal", cairo: "Cairo", almarai: "Almarai", kufi: "Noto Kufi Arabic", rubik: "Rubik",
};
const LOGO_SIZE = 128;

/** Reads an image file and shrinks it to a small square PNG that fits in the student's settings. */
function shrinkImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, LOGO_SIZE / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")!.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

const same = (a: Look, b: Look) => (Object.keys(DEFAULT_LOOK) as (keyof Look)[]).every((k) => a[k] === b[k]);

export default function AppearancePage() {
  const { t } = useI18n();
  const { setChoice } = useTheme();
  const a = useAppearance();
  const L = t.look;
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState(false);
  const look: Look = { accent: a.accent, surface: a.surface, radius: a.radius, font: a.font, bg: a.bg, scale: a.scale, glass: a.glass, glow: a.glow };

  const applyPreset = (k: PresetKey) => {
    a.update(PRESETS[k].look);
    const theme = PRESETS[k].theme;
    if (theme) setChoice(theme);
  };

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    setLogoError(false);
    try {
      a.update({ logo: await shrinkImage(file) });
    } catch {
      setLogoError(true);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="t-h1">{L.title}</h1>
          <p className="t-md t-muted mt-1 max-w-2xl">{L.sub}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="t-sm t-muted flex items-center gap-1"><Icon name="done" size={16} />{L.saved}</span>
          <button className="btn btn-ghost btn-sm" onClick={a.reset} disabled={same(look, DEFAULT_LOOK)}>{L.reset}</button>
        </div>
      </div>

      {/* Ready-made looks */}
      <section className="flex flex-col gap-3" aria-labelledby="presets-h">
        <h2 id="presets-h" className="t-h3">{L.presets}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-labelledby="presets-h">
          {(Object.keys(PRESETS) as PresetKey[]).map((k) => {
            const on = same(look, PRESETS[k].look);
            return (
              <button
                key={k}
                role="radio"
                aria-checked={on}
                onClick={() => applyPreset(k)}
                className={`card flex flex-col items-start gap-2 p-3 text-start transition-shadow hover:shadow-md ${on ? "ring-2 ring-primary" : ""}`}
              >
                <PresetSwatch k={k} />
                <span className="t-md font-semibold">{L.preset[k]}</span>
                <span className="t-xs t-muted">{L.presetHint[k]}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <Group title={L.mode}><ThemePicker /></Group>

          <Group title={L.accent}>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={L.accent}>
              {ACCENTS.map((c) => (
                <button
                  key={c}
                  role="radio"
                  aria-checked={a.accent === c}
                  aria-label={L.accents[c]}
                  title={L.accents[c]}
                  onClick={() => a.update({ accent: c })}
                  className={`grid size-10 place-items-center rounded-full border-2 transition-transform hover:scale-105 ${a.accent === c ? "border-text" : "border-transparent"}`}
                >
                  <span className={`accent-dot grid size-8 place-items-center rounded-full ${c === "default" ? "accent-dot-default" : ""}`} style={c === "default" ? undefined : ({ "--dot": `var(--subj-${c})` } as CSSProperties)}>
                    {a.accent === c && <Icon name="done" size={16} className="text-white" />}
                  </span>
                </button>
              ))}
            </div>
          </Group>

          <Group title={L.font}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={L.font}>
              {FONTS.map((f) => (
                <button
                  key={f}
                  role="radio"
                  aria-checked={a.font === f}
                  onMouseEnter={() => loadFont(f)}
                  onFocus={() => loadFont(f)}
                  onClick={() => a.update({ font: f })}
                  className={`flex flex-col items-start rounded-md border p-3 text-start ${a.font === f ? "border-primary bg-primary-soft" : "border-border bg-surface hover:bg-surface-2"}`}
                >
                  <span className="t-lg" style={{ fontFamily: `"${FONT_FAMILY[f]}", system-ui` }}>أبجد هوز</span>
                  <span className="t-xs t-muted">{FONT_NAMES[f]}</span>
                </button>
              ))}
            </div>
          </Group>

          <div className="grid gap-4 md:grid-cols-2">
            <Group title={L.size}>
              <Choices value={a.scale} options={SCALES.map((s, i) => [s, L.sizes[i]])} onChange={(scale) => a.update({ scale })} label={L.size} />
            </Group>
            <Group title={L.radius}>
              <Choices value={a.radius} options={RADII.map((r) => [r, L.radii[r]])} onChange={(radius) => a.update({ radius })} label={L.radius} />
            </Group>
            <Group title={L.surface}>
              <Choices value={a.surface} options={SURFACES.map((s) => [s, L.surfaces[s]])} onChange={(surface) => a.update({ surface })} label={L.surface} />
            </Group>
            <Group title={L.bg}>
              <Choices value={a.bg} options={BACKGROUNDS.map((b) => [b, L.bgs[b]])} onChange={(bg) => a.update({ bg })} label={L.bg} />
            </Group>
          </div>

          <Group title={L.effects}>
            <div className="flex flex-col divide-y divide-border">
              <Toggle label={L.glass} hint={L.glassHint} on={a.glass} onChange={(glass) => a.update({ glass })} />
              <Toggle label={L.glow} hint={L.glowHint} on={a.glow} onChange={(glow) => a.update({ glow })} />
            </div>
          </Group>

          <JoyGroup />

          {/* The student's own university: shown only to them */}
          <Group title={L.identity} sub={L.identitySub}>
            <div className="grid gap-4 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center gap-2">
                <div className="grid size-24 place-items-center overflow-hidden rounded-lg border border-border bg-surface-2">
                  {a.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.logo} alt={L.logo} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <Icon name="image" size={32} className="t-muted" />
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" id="logo-file" onChange={(e) => onLogo(e.target.files?.[0])} />
                <div className="flex gap-1">
                  <label htmlFor="logo-file" className="btn btn-soft btn-sm cursor-pointer"><Icon name="upload" size={16} />{a.logo ? L.changeLogo : L.uploadLogo}</label>
                  {a.logo && <button className="btn btn-ghost btn-sm" onClick={() => a.update({ logo: "" })}>{L.removeLogo}</button>}
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <label className="field">
                  <span>{L.university}</span>
                  <input className="input" value={a.university} maxLength={80} placeholder={L.uniPlaceholder} onChange={(e) => a.update({ university: e.target.value })} />
                </label>
                <label className="field">
                  <span>{L.college}</span>
                  <input className="input" value={a.college} maxLength={80} placeholder={L.collegePlaceholder} onChange={(e) => a.update({ college: e.target.value })} />
                </label>
                <p className={`t-xs ${logoError ? "text-error" : "t-muted"}`} role={logoError ? "alert" : undefined}>{logoError ? L.logoError : L.logoHint}</p>
              </div>
            </div>
          </Group>
        </div>

        {/* Live preview */}
        <aside className="lg:sticky lg:top-6 lg:self-start" aria-label={L.preview}>
          <div className="flex flex-col gap-3">
            <h2 className="t-h3">{L.preview}</h2>
            <div className="card flex flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md bg-primary-soft text-primary">
                  {a.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.logo} alt="" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <Icon name="book" size={22} />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="t-md truncate font-semibold">{a.university || t.look.identity}</p>
                  <p className="t-xs t-muted truncate">{a.college || t.look.collegePlaceholder}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2 rounded-md border border-border bg-surface-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="t-h3">{L.previewTitle}</h3>
                  <span className="badge badge-primary">{L.previewTag}</span>
                </div>
                <p className="t-sm t-muted">{L.previewBody}</p>
                <div className="h-2 overflow-hidden rounded-full bg-surface">
                  <div className="h-full w-2/3 rounded-full bg-primary" />
                </div>
              </div>
              <input className="input" placeholder={t.look.uniPlaceholder} readOnly />
              <div className="flex gap-2">
                <button className="btn btn-primary flex-1"><Icon name="clock" size={18} />{L.previewBtn}</button>
                <button className="btn btn-soft">{L.previewSoft}</button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Group({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-3 p-5">
      <div>
        <h2 className="t-md font-semibold">{title}</h2>
        {sub && <p className="t-sm t-muted mt-1">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

function Choices<V extends string | number>({ value, options, onChange, label }: {
  value: V; options: (readonly [V, string])[]; onChange: (v: V) => void; label: string;
}) {
  return (
    <div className="tabs self-start" role="radiogroup" aria-label={label}>
      {options.map(([v, name]) => (
        <button key={String(v)} className="tab" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>{name}</button>
      ))}
    </div>
  );
}

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div>
        <p className="t-md font-medium">{label}</p>
        {hint && <p className="t-sm t-muted">{hint}</p>}
      </div>
      <button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
    </div>
  );
}

/** A small picture of each ready-made look. Its colours are fixed in globals.css (.swatch-*). */
function PresetSwatch({ k }: { k: PresetKey }) {
  return (
    <div className={`swatch swatch-${k} flex h-16 w-full items-end overflow-hidden rounded-md border border-border p-2`} aria-hidden>
      <div className="swatch-card flex h-full flex-1 flex-col justify-end gap-1 p-1.5">
        <div className="swatch-acc h-1.5 w-3/4 opacity-40" />
        <div className="swatch-acc h-3 w-1/2" />
      </div>
    </div>
  );
}

/** Confetti and the celebration sound: on by default, either can be turned off. */
function JoyGroup() {
  const J = useJoy().settings;
  const [joy, setJoy] = usePref<Partial<JoySettings>>("joy", {});
  const s = { ...JOY_DEFAULT, ...joy };
  const set = (v: Partial<JoySettings>) => {
    setJoy({ ...s, ...v });
    if (v.confetti || v.sound) celebrate("small");
  };
  return (
    <Group title={J.title} sub={J.sub}>
      <div className="flex flex-col divide-y divide-border">
        <Toggle label={J.confetti} on={s.confetti} onChange={(confetti) => set({ confetti })} />
        <Toggle label={J.sound} on={s.sound} onChange={(sound) => set({ sound })} />
      </div>
    </Group>
  );
}
