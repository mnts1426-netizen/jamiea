"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/Providers";
import { currentMeter, effectivePlan, limitsFor, type Meter } from "@/lib/limits";

/** The student's plan in force, its limits, and how much of each limit is used (live from the server's meter). */
export function useUsage() {
  const { user, profile } = useAuth();
  const [meter, setMeter] = useState<Meter | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db(), "users", user.uid, "usage", "meter"),
      (snap) => setMeter((snap.data() as Meter | undefined) ?? {}),
      () => setMeter({}),
    );
  }, [user]);
  // Re-check every minute so a window that has ended shows as refreshed.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const plan = effectivePlan(profile?.plan, profile?.planUntil, now);
  const createdAt = profile?.createdAt?.toMillis?.();
  const limits = limitsFor(plan, createdAt, now, profile?.quota);
  const m = currentMeter(meter ?? undefined, now);
  return { plan, limits, ...m, ready: meter !== null, isNew: limits.window < limitsFor(plan, undefined, now).window, now };
}
