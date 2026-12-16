"use client";

import { useEffect } from "react";
import { auth } from "@/lib/firebase";

let sent = 0;

/** Sends a browser error to the owner's error list (at most 5 per page load). */
export function reportError(message: string, stack = "") {
  if (sent >= 5 || typeof window === "undefined") return;
  sent++;
  void (async () => {
    const token = await auth().currentUser?.getIdToken();
    if (!token) return;
    await fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ message: message.slice(0, 500), stack: stack.slice(0, 3000), page: location.pathname, ua: navigator.userAgent.slice(0, 400) }),
    });
  })().catch(() => {});
}

/** Catches uncaught errors and failed promises on student pages. */
export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => reportError(e.message || "error", e.error?.stack ?? `${e.filename}:${e.lineno}`);
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as Error | undefined;
      reportError(String(r?.message ?? r ?? "unhandled rejection"), r?.stack ?? "");
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
