"use client";

import { useEffect, useState } from "react";
import { doc, increment, onSnapshot, setDoc, collection, query, orderBy, limit } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/components/Providers";
import { dayKey } from "@/lib/study";

/* A small daily log (one document per day) used by the stats page, goals and badges. */

export type Activity = { id: string; cards?: number; quizzes?: number; notes?: number };

export function bump(field: "cards" | "quizzes" | "notes", by = 1) {
  const u = auth().currentUser;
  if (!u) return;
  void setDoc(doc(db(), "users", u.uid, "activity", dayKey()), { [field]: increment(by) }, { merge: true }).catch(() => undefined);
}

export function useActivity(days = 60) {
  const { user } = useAuth();
  const [items, setItems] = useState<Activity[]>([]);
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "users", user.uid, "activity"), orderBy("__name__", "desc"), limit(days));
    return onSnapshot(q, (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Activity, "id">) }))));
  }, [user, days]);
  return items;
}
