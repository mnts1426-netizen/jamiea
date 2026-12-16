"use client";

import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";

type Ann = { id: string; title: string; body: string; level: "info" | "success" | "warning" };
const KEY = "dismissedAnnouncements";

/** The owner's newest announcement as a banner, until the student dismisses it. */
export function Announcements() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [items, setItems] = useState<Ann[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHidden(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
    if (!user) return;
    let live = true;
    (async () => {
      const token = await auth().currentUser?.getIdToken();
      const res = await fetch("/api/announcements", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok && live) setItems(((await res.json()) as { items: Ann[] }).items);
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [user]);

  const a = items.find((x) => !hidden.includes(x.id));
  if (!a) return null;
  const dismiss = () => {
    const next = [...hidden, a.id].slice(-50);
    setHidden(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const icon = a.level === "warning" ? "alert" : a.level === "success" ? "success" : "bell";
  return (
    <div className={`alert alert-${a.level} mb-4 items-start`} role="status">
      <Icon name={icon} size={18} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{a.title}</p>
        {a.body && <p className="t-sm mt-1 whitespace-pre-line">{a.body}</p>}
      </div>
      <button className="btn btn-text btn-icon !min-h-8 !w-8" onClick={dismiss} aria-label={t.ann.dismiss}><Icon name="x" size={16} /></button>
    </div>
  );
}
