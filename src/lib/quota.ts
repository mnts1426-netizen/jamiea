"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/Providers";
import { aiLimit, usageDay } from "@/lib/limits";

/** How many AI requests the student has used today, and their plan's daily limit. */
export function useAiQuota(): { used: number; limit: number; ready: boolean } {
  const { user, profile } = useAuth();
  const [used, setUsed] = useState<number | null>(null);
  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db(), "users", user.uid, "usage", usageDay()),
      (snap) => setUsed(Number(snap.data()?.count ?? 0)),
      () => setUsed(0),
    );
  }, [user]);
  const limit = aiLimit(profile?.plan, profile?.createdAt?.toMillis?.());
  return { used: used ?? 0, limit, ready: used !== null };
}
