"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/Providers";
import { SITE_LOOK, SITE_THEME } from "@/lib/look";

/* The student's own look for the platform ("مظهري"): accent colour, surfaces, font, text size,
   corners, background and effects, plus their university name, college and logo.
   Kept in localStorage (applied before the first paint by layout.tsx) and in Firestore at
   users/{uid}/prefs/appearance, so it follows the student to every device. */

export const ACCENTS = ["default", "blue", "violet", "mint", "orange", "coral", "pink", "teal", "yellow"] as const;
export const SURFACES = ["default", "deep", "warm"] as const;
export const RADII = ["sharp", "default", "round"] as const;
export const FONTS = ["plex", "readex", "tajawal", "cairo", "almarai", "kufi", "rubik"] as const;
export const BACKGROUNDS = ["plain", "grid", "aurora"] as const;
export const SCALES = [0.9, 1, 1.1, 1.2] as const;

export type Look = {
  accent: (typeof ACCENTS)[number];
  surface: (typeof SURFACES)[number];
  radius: (typeof RADII)[number];
  font: (typeof FONTS)[number];
  bg: (typeof BACKGROUNDS)[number];
  scale: number;
  glass: boolean;
  glow: boolean;
};
export type Identity = { university: string; college: string; logo: string };
export type AppearanceState = Look & Identity;

/** The platform's own look, chosen by the owner: a new student starts with it, and "reset" goes back to it. */
export const DEFAULT_LOOK: Look = { ...SITE_LOOK };
/** The earlier plain look, kept as a ready-made choice. */
const CLASSIC_LOOK: Look = {
  accent: "default", surface: "default", radius: "default", font: "plex", bg: "plain", scale: 1, glass: false, glow: false,
};
const DEFAULT_IDENTITY: Identity = { university: "", college: "", logo: "" };

export const PRESETS: Record<"default" | "future" | "classic" | "calm" | "paper", { look: Look; theme?: "light" | "dark" }> = {
  default: { look: DEFAULT_LOOK, theme: SITE_THEME },
  future: { look: { accent: "violet", surface: "deep", radius: "default", font: "readex", bg: "aurora", scale: 1, glass: true, glow: true }, theme: "dark" },
  classic: { look: CLASSIC_LOOK, theme: "light" },
  calm: { look: { accent: "mint", surface: "default", radius: "round", font: "tajawal", bg: "plain", scale: 1, glass: false, glow: false } },
  paper: { look: { accent: "orange", surface: "warm", radius: "default", font: "almarai", bg: "plain", scale: 1, glass: false, glow: false }, theme: "light" },
};
export type PresetKey = keyof typeof PRESETS;

const FONT_URL: Record<Look["font"], string | null> = {
  plex: null, // already loaded by layout.tsx
  readex: "Readex+Pro:wght@400;500;600;700",
  tajawal: "Tajawal:wght@400;500;700",
  cairo: "Cairo:wght@400;500;600;700",
  almarai: "Almarai:wght@400;700",
  kufi: "Noto+Kufi+Arabic:wght@400;500;600;700",
  rubik: "Rubik:wght@400;500;600;700",
};

export function loadFont(font: Look["font"]) {
  const family = FONT_URL[font];
  if (!family || document.getElementById(`font-${font}`)) return;
  const link = document.createElement("link");
  link.id = `font-${font}`;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  document.head.appendChild(link);
}

/** Puts the look on <html>. layout.tsx has a copy of this for the first paint. */
export function applyLook(l: Look) {
  const d = document.documentElement.dataset;
  const set = (k: string, v: string | null) => (v ? (d[k] = v) : delete d[k]);
  set("accent", l.accent === "default" ? null : l.accent);
  set("surface", l.surface === "default" ? null : l.surface);
  set("radius", l.radius === "default" ? null : l.radius);
  set("font", l.font === "plex" ? null : l.font);
  set("bg", l.bg === "plain" ? null : l.bg);
  set("glass", l.glass ? "on" : null);
  set("glow", l.glow ? "on" : null);
  document.documentElement.style.setProperty("--text-scale", String(l.scale));
  loadFont(l.font);
}

type Ctx = AppearanceState & { update: (p: Partial<AppearanceState>) => void; reset: () => void };
const AppearanceCtx = createContext<Ctx | null>(null);

const KEY = "appearance";
const readLocal = (): AppearanceState => {
  try {
    return { ...DEFAULT_LOOK, ...DEFAULT_IDENTITY, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<AppearanceState>) };
  } catch {
    return { ...DEFAULT_LOOK, ...DEFAULT_IDENTITY };
  }
};
const lookOf = (s: AppearanceState): Look => ({
  accent: s.accent, surface: s.surface, radius: s.radius, font: s.font, bg: s.bg, scale: s.scale, glass: s.glass, glow: s.glow,
});

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<AppearanceState>({ ...DEFAULT_LOOK, ...DEFAULT_IDENTITY });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(readLocal());
  }, []);

  // The saved copy in Firestore wins once it arrives (a change made on another device).
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db(), "users", user.uid, "prefs", "appearance"), (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      const next = { ...DEFAULT_LOOK, ...DEFAULT_IDENTITY, ...(snap.data() as Partial<AppearanceState>) };
      localStorage.setItem(KEY, JSON.stringify(next));
      setState(next);
    });
  }, [user]);

  useEffect(() => applyLook(lookOf(state)), [state]);

  const save = useCallback(
    (next: AppearanceState) => {
      localStorage.setItem(KEY, JSON.stringify(next));
      if (user) void setDoc(doc(db(), "users", user.uid, "prefs", "appearance"), next).catch(() => {});
    },
    [user],
  );

  const update = useCallback(
    (p: Partial<AppearanceState>) =>
      setState((cur) => {
        const next = { ...cur, ...p };
        save(next);
        return next;
      }),
    [save],
  );
  const reset = useCallback(() => update({ ...DEFAULT_LOOK }), [update]);

  const value = useMemo(() => ({ ...state, update, reset }), [state, update, reset]);
  return <AppearanceCtx.Provider value={value}>{children}</AppearanceCtx.Provider>;
}

export function useAppearance(): Ctx {
  const v = useContext(AppearanceCtx);
  if (!v) throw new Error("useAppearance must be used inside AppearanceProvider");
  return v;
}
