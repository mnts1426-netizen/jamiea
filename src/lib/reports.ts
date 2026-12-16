"use client";

import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

/** Flags a shared file or group post for the owner of the platform to review. */
export function report(kind: "library" | "post", ref: string, reason: string, title: string) {
  const u = auth().currentUser;
  if (!u) return Promise.resolve();
  return addDoc(collection(db(), "reports"), { by: u.uid, kind, ref, reason: reason.slice(0, 500), title: title.slice(0, 200), createdAt: serverTimestamp() });
}
