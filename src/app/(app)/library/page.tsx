"use client";

import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { CategoryChip } from "@/components/CategoryChip";
import { Empty, PageHeader } from "@/components/ui";
import { callApi, type Category } from "@/lib/data";
import { useX } from "@/lib/dictionary-extra";
import { report } from "@/lib/reports";

type Entry = { id: string; ownerUid: string; ownerName: string; name: string; course: string; courseName: string; category: Category; size: number; contentType: string };
const normalize = (c: string) => c.toUpperCase().replace(/[\s_-]+/g, "");

export default function LibraryPage() {
  const x = useX();
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const [course, setCourse] = useState("");
  const [items, setItems] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [reported, setReported] = useState<string[]>([]);

  useEffect(() => {
    const code = normalize(course);
    const q = code.length >= 2
      ? query(collection(db(), "library"), where("course", "==", code), limit(100))
      : query(collection(db(), "library"), orderBy("createdAt", "desc"), limit(30));
    return onSnapshot(q, (s) => setItems(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Entry, "id">) }))), () => setItems([]));
  }, [course]);

  const open = async (e: Entry) => {
    setError("");
    const win = window.open("", "_blank");
    try {
      const { url } = await callApi<{ url: string }>("/api/library", { action: "open", id: e.id });
      if (win) win.location.href = url;
      else window.location.assign(url);
    } catch {
      win?.close();
      setError(x.library.gone);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={x.nav.library} sub={x.library.sub} icon="library" />
      <label className="flex h-14 max-w-xl items-center gap-3 rounded-2xl border border-line bg-card px-4">
        <Icon name="search" size={20} className="text-mute" />
        <input className="flex-1 bg-transparent outline-none" dir="auto" value={course} onChange={(e) => setCourse(e.target.value)} placeholder={x.library.searchPh} aria-label={x.library.searchPh} />
      </label>
      <p className="-mt-3 t-xs text-mute">{course.trim().length >= 2 ? x.library.results.replace("{c}", normalize(course)) : x.library.recent} · {x.library.howToShare}</p>
      {error && <p className="rounded-xl bg-bad-soft p-3 text-sm text-bad">{error}</p>}
      {items.length === 0 ? (
        <Empty icon="library" title={x.library.none} sub={x.library.noneSub} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((e) => (
            <div key={e.id} className="card card-hover flex flex-col gap-3 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded-xl bg-bg text-[11px] font-bold text-mute">
                  {e.contentType === "application/pdf" ? "PDF" : "IMG"}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <button onClick={() => open(e)} className="truncate text-start font-semibold hover:text-acc">
                    {e.name}
                  </button>
                  <span className="t-xs text-mute" dir="auto">
                    {e.course} {e.courseName && `· ${e.courseName}`}
                  </span>
                  <span className="t-xs text-mute">{x.library.by.replace("{name}", e.ownerName || "—")}</span>
                </div>
                {(e.ownerUid === user?.uid || profile?.role === "admin") && (
                  <button
                    className="text-mute hover:text-bad"
                    aria-label={t.delete}
                    onClick={() => confirm(t.confirmDelete) && callApi("/api/library", { action: "remove", id: e.id }).catch(() => undefined)}
                  >
                    <Icon name="trash" size={18} />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <CategoryChip category={e.category} />
                {e.ownerUid !== user?.uid && (
                  <button
                    className="btn btn-text btn-sm ms-auto"
                    disabled={reported.includes(e.id)}
                    onClick={async () => {
                      const reason = prompt(x.reports.why);
                      if (!reason?.trim()) return;
                      await report("library", e.id, reason.trim(), e.name);
                      setReported([...reported, e.id]);
                    }}
                  >
                    <Icon name="alert" size={14} /> {reported.includes(e.id) ? x.reports.sent : x.reports.report}
                  </button>
                )}
                <button className={`btn btn-soft btn-sm ${e.ownerUid === user?.uid ? "ms-auto" : ""}`} onClick={() => open(e)}>
                  {t.open}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
