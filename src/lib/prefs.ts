"use client";

import { useCallback, useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/components/Providers";

/* A student's study settings (term dates, goals, budget, GPA table, references...), saved to their account
   so they follow them to every device. A copy is kept in this browser so pages can read it instantly. */

export const PREF_KEYS = ["term", "goals", "budget", "gpaScale", "gpaPrev", "gradeTable4", "gradeTable5", "absenceLimit", "references", "remindersOff", "joy"] as const;
export type PrefKey = (typeof PREF_KEYS)[number];
const EVENT = "prefs-change";

const readLocal = <T,>(key: PrefKey, fallback: T): T => {
  try {
    const raw = localStorage.getItem(`pref:${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
};

export function savePref(key: PrefKey, value: unknown) {
  localStorage.setItem(`pref:${key}`, JSON.stringify(value));
  window.dispatchEvent(new Event(EVENT));
  const u = auth().currentUser;
  if (u) void setDoc(doc(db(), "users", u.uid, "prefs", "study"), { [key]: JSON.stringify(value) }, { merge: true }).catch(() => undefined);
}

/** Read a setting synchronously (for code outside React, such as reminders and calendar export). */
export const getPref = readLocal;

/** Keeps this browser's copy in step with the account. Mounted once, in the app shell. */
export function PrefsSync() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db(), "users", user.uid, "prefs", "study"), (snap) => {
      const data = snap.data() ?? {};
      let changed = false;
      for (const k of PREF_KEYS) {
        if (typeof data[k] === "string" && localStorage.getItem(`pref:${k}`) !== data[k]) {
          localStorage.setItem(`pref:${k}`, data[k]);
          changed = true;
        }
      }
      if (changed) window.dispatchEvent(new Event(EVENT));
    });
  }, [user]);
  return null;
}

/** A setting as React state: starts from the saved value and updates when another device changes it. */
export function usePref<T>(key: PrefKey, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(fallback);
  useEffect(() => {
    const load = () => setValue(readLocal(key, fallback));
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
    // The fallback is a default only; it must not reload the value when a new object is passed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (v: T) => {
      setValue(v);
      savePref(key, v);
    },
    [key],
  );
  return [value, set];
}
