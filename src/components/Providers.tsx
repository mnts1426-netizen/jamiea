"use client";

import { SITE_THEME } from "@/lib/look";
import type { Quota } from "@/lib/limits";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { deviceId } from "@/lib/deviceId";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "@/lib/firebase";
import { dictionaries, type Dict, type Locale } from "@/lib/dictionary";
import { emailToUsername, OPEN_TESTING } from "@/lib/access";

/* ---------- language ---------- */
type I18n = { locale: Locale; t: Dict; setLocale: (l: Locale) => void; fmt: (s: string, v: Record<string, string | number>) => string };
const I18nCtx = createContext<I18n | null>(null);

/* ---------- theme ---------- */
type Theme = "light" | "dark";
/** "system" follows the device; "light"/"dark" is the student's saved choice. */
export type ThemeChoice = Theme | "system";
type ThemeState = { theme: Theme; choice: ThemeChoice; toggle: () => void; setChoice: (c: ThemeChoice) => void };
const ThemeCtx = createContext<ThemeState | null>(null);

/* ---------- account ---------- */
export type Profile = {
  email: string;
  name: string;
  username?: string;
  status: "pending" | "approved" | "suspended";
  role: "student" | "moderator" | "admin";
  plan: "free" | "basic" | "premium";
  /** When a paid plan or trial ends (ms). Missing means it doesn't end. */
  planUntil?: number;
  planSource?: "admin" | "trial" | "code";
  trialUsed?: boolean;
  /** A discount code saved for when the student subscribes. */
  discount?: { code: string; percent: number; plan: "basic" | "premium" };
  createdAt?: { toMillis(): number };
  /** The owner's change to this student's limits. */
  quota?: Quota;
  /** This account's main device (a browser id): only it can sign the other devices out. */
  primaryDevice?: string;
  /** When the main device signed the other devices out (ms): older sign-ins end. */
  signOutAt?: number;
};
type AuthState = { user: User | null; profile: Profile | null; loading: boolean };
const AuthCtx = createContext<AuthState>({ user: null, profile: null, loading: true });

export function Providers({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");
  const [choice, setChoiceState] = useState<ThemeChoice>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const theme: Theme = choice === "system" ? (systemDark ? "dark" : "light") : choice;
  const [state, setState] = useState<AuthState>({ user: null, profile: null, loading: firebaseConfigured });

  // Restore saved choices once on the client (after hydration, so server and client HTML match).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const l = localStorage.getItem("locale");
    if (l === "ar" || l === "en") setLocaleState(l);
    const th = localStorage.getItem("theme");
    setChoiceState(th === "light" || th === "dark" || th === "system" ? th : SITE_THEME);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    setThemeReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // While the student has not picked a mode, follow the device as it changes.
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  // The script in layout.tsx sets the mode before the first paint; this keeps it in sync afterwards.
  useEffect(() => {
    if (themeReady) document.documentElement.dataset.theme = theme;
  }, [theme, themeReady]);

  // An invite link (?ref=code) is remembered until the new account is made, then claimed once.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref && /^[a-z0-9]{7}$/.test(ref)) localStorage.setItem("ref", ref);
  }, []);
  useEffect(() => {
    const code = localStorage.getItem("ref");
    if (!code || !state.user || state.profile?.status !== "approved") return;
    localStorage.removeItem("ref");
    void state.user.getIdToken().then((token) =>
      fetch("/api/referral", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: "claim", code }) }).catch(() => undefined),
    );
  }, [state.user, state.profile?.status]);

  // The first device to open the account becomes its main device. A sign-in older than the main
  // device's "sign out of the other devices" ends here at once.
  useEffect(() => {
    const { user, profile } = state;
    if (!user || profile?.status !== "approved") return;
    if (!profile.primaryDevice) {
      void user.getIdToken().then((token) =>
        fetch("/api/account/device", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: "register", deviceId: deviceId() }) }).catch(() => undefined),
      );
    }
    if (profile.signOutAt) {
      void user.getIdTokenResult().then((r) => {
        if (Date.parse(r.authTime) < profile.signOutAt! - 1000) void signOut(auth());
      });
    }
  }, [state]);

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
      // Metadata changes too, so we hear when a new profile has reached the server: the data
      // rules read it, and the app's other listeners would be refused before it is there.
      unsubProfile = onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
        if (!snap.exists()) {
          // First sign-in: create the profile. In the testing period it is active straight away;
          // otherwise it waits for the owner to activate it.
          const username = emailToUsername(user.email);
          void setDoc(ref, {
            email: username ? "" : (user.email ?? ""),
            username,
            name: (user.displayName || sessionStorage.getItem("signupName") || username).slice(0, 80),
            status: OPEN_TESTING ? "approved" : "pending",
            role: "student",
            plan: "free",
            createdAt: serverTimestamp(),
          });
          return;
        }
        if (snap.metadata.hasPendingWrites) return;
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

  const setChoice = useCallback((c: ThemeChoice) => {
    localStorage.setItem("theme", c);
    setChoiceState(c);
  }, []);
  const themeState = useMemo<ThemeState>(
    () => ({ theme, choice, setChoice, toggle: () => setChoice(theme === "dark" ? "light" : "dark") }),
    [theme, choice, setChoice],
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
