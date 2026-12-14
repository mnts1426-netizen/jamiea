"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "@/lib/firebase";
import { dictionaries, type Dict, type Locale } from "@/lib/dictionary";

/* ---------- language ---------- */
type I18n = { locale: Locale; t: Dict; setLocale: (l: Locale) => void; fmt: (s: string, v: Record<string, string | number>) => string };
const I18nCtx = createContext<I18n | null>(null);

/* ---------- theme ---------- */
type Theme = "light" | "dark";
type ThemeState = { theme: Theme; toggle: () => void };
const ThemeCtx = createContext<ThemeState | null>(null);

/* ---------- account ---------- */
export type Profile = {
  email: string;
  name: string;
  status: "pending" | "approved" | "suspended";
  role: "student" | "admin";
  plan: "free" | "basic" | "premium";
};
type AuthState = { user: User | null; profile: Profile | null; loading: boolean };
const AuthCtx = createContext<AuthState>({ user: null, profile: null, loading: true });

export function Providers({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");
  const [theme, setTheme] = useState<Theme>("light");
  const [state, setState] = useState<AuthState>({ user: null, profile: null, loading: firebaseConfigured });

  // Restore saved choices once on the client (after hydration, so server and client HTML match).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const l = localStorage.getItem("locale");
    if (l === "ar" || l === "en") setLocaleState(l);
    const th = localStorage.getItem("theme");
    if (th === "light" || th === "dark") setTheme(th);
    else if (window.matchMedia("(prefers-color-scheme: dark)").matches) setTheme("dark");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Keep the signed-in user and their profile document in sync.
  useEffect(() => {
    if (!firebaseConfigured) return;
    let unsubProfile: (() => void) | undefined;
    const unsub = onAuthStateChanged(auth(), (user) => {
      unsubProfile?.();
      if (!user) {
        setState({ user: null, profile: null, loading: false });
        return;
      }
      const ref = doc(db(), "users", user.uid);
      unsubProfile = onSnapshot(ref, (snap) => {
        if (!snap.exists()) {
          // First sign-in: create the profile as pending; the owner activates it.
          void setDoc(ref, {
            email: user.email ?? "",
            name: user.displayName ?? "",
            status: "pending",
            role: "student",
            plan: "free",
            createdAt: serverTimestamp(),
          });
          return;
        }
        setState({ user, profile: snap.data() as Profile, loading: false });
      });
    });
    return () => {
      unsub();
      unsubProfile?.();
    };
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("locale", l);
  }, []);

  const i18n = useMemo<I18n>(
    () => ({
      locale,
      t: dictionaries[locale],
      setLocale,
      fmt: (s, v) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? "")),
    }),
    [locale, setLocale],
  );

  const themeState = useMemo<ThemeState>(
    () => ({
      theme,
      toggle: () =>
        setTheme((cur) => {
          const next = cur === "dark" ? "light" : "dark";
          localStorage.setItem("theme", next);
          return next;
        }),
    }),
    [theme],
  );

  return (
    <I18nCtx.Provider value={i18n}>
      <ThemeCtx.Provider value={themeState}>
        <AuthCtx.Provider value={state}>{children}</AuthCtx.Provider>
      </ThemeCtx.Provider>
    </I18nCtx.Provider>
  );
}

export function useI18n(): I18n {
  const v = useContext(I18nCtx);
  if (!v) throw new Error("useI18n outside Providers");
  return v;
}
export function useTheme(): ThemeState {
  const v = useContext(ThemeCtx);
  if (!v) throw new Error("useTheme outside Providers");
  return v;
}
export const useAuth = (): AuthState => useContext(AuthCtx);
