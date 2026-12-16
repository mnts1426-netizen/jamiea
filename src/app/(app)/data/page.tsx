"use client";

import { useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/ui";
import { removeItem, updateItem, useCol, type Col, type Subject, type Task } from "@/lib/data";
import { dayKey, download } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";

const ALL: Col[] = ["subjects", "files", "notes", "cards", "tasks", "lectures", "quizzes", "attempts", "sessions", "expenses"];

export default function DataPage() {
  const x = useX();
  const { t } = useI18n();
  const tasks = useCol<Task>("tasks").items;
  const subjects = useCol<Subject>("subjects").items;
  const [busy, setBusy] = useState("");
  const [done, setDone] = useState("");

  const backup = async () => {
    const u = auth().currentUser;
    if (!u) return;
    setBusy("backup");
    const out: Record<string, unknown[]> = {};
    for (const c of ALL) {
      const snap = await getDocs(collection(db(), "users", u.uid, c));
      out[c] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    download(`backup-${dayKey()}.json`, JSON.stringify(out, null, 2), "application/json");
    setBusy("");
    setDone(x.data.backupDone);
  };

  const clearDone = async () => {
    if (!confirm(t.confirmDelete)) return;
    setBusy("clear");
    await Promise.all(tasks.filter((k) => k.done).map((k) => removeItem("tasks", k.id)));
    setBusy("");
    setDone(x.data.clearDone);
  };

  const newTerm = async () => {
    if (!confirm(x.data.newTermConfirm)) return;
    setBusy("term");
    await Promise.all(subjects.map((s) => updateItem("subjects", s.id, { absences: [] })));
    setBusy("");
    setDone(x.data.newTermDone);
  };

  const cards: { key: string; icon: "download" | "check" | "repeat"; title: string; sub: string; action: () => void; cta: string }[] = [
    { key: "backup", icon: "download", title: x.data.backup, sub: x.data.backupSub, action: backup, cta: x.data.backupCta },
    { key: "clear", icon: "check", title: x.data.clear, sub: x.data.clearSub.replace("{n}", String(tasks.filter((k) => k.done).length)), action: clearDone, cta: x.data.clearCta },
    { key: "term", icon: "repeat", title: x.data.newTerm, sub: x.data.newTermSub, action: newTerm, cta: x.data.newTermCta },
  ];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={x.nav.data} sub={x.data.sub} icon="inbox" />
      {done && <p className="rounded-xl bg-ok-soft p-3 text-sm text-ok">{done}</p>}
      {cards.map((c) => (
        <div key={c.key} className="card flex flex-wrap items-center gap-4 p-5">
          <span className="flex size-11 items-center justify-center rounded-xl bg-acc-soft text-acc">
            <Icon name={c.icon} size={20} />
          </span>
          <div className="flex min-w-48 flex-1 flex-col">
            <strong>{c.title}</strong>
            <span className="t-sm text-mute">{c.sub}</span>
          </div>
          <button className="btn btn-soft" disabled={!!busy} onClick={c.action}>
            {busy === c.key ? t.working : c.cta}
          </button>
        </div>
      ))}
      <Link href="/account" className="link t-sm">
        {x.data.accountLink}
      </Link>
      <p className="t-xs text-mute">{x.data.privacy}</p>
    </div>
  );
}
