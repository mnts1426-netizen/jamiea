"use client";

import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/ui";
import { callApi } from "@/lib/data";
import { useX } from "@/lib/dictionary-extra";

type Report = { id: string; kind: "library" | "post"; ref: string; reason: string; title: string };

/** The owner's list of reported library files and group posts. */
export default function ReportsPage() {
  const x = useX();
  const { t } = useI18n();
  const { profile } = useAuth();
  const [items, setItems] = useState<Report[]>([]);
  const admin = profile?.role === "admin";

  useEffect(() => {
    if (!admin) return;
    return onSnapshot(query(collection(db(), "reports"), orderBy("createdAt", "desc")), (s) =>
      setItems(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Report, "id">) }))),
    );
  }, [admin]);

  if (!admin) return <Empty icon="lock" title={t.notAdmin} />;
  const dismiss = (r: Report) => deleteDoc(doc(db(), "reports", r.id));

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={x.reports.title} sub={x.reports.sub} icon="alert" />
      {items.length === 0 && <Empty icon="success" title={x.reports.none} />}
      {items.map((r) => (
        <div key={r.id} className="card flex flex-col gap-3 p-5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-warm-soft px-2.5 py-1 text-xs font-semibold text-warm">{r.kind === "library" ? x.nav.library : x.nav.groups}</span>
            <strong className="flex-1 truncate">{r.title}</strong>
          </div>
          <p className="t-sm">{r.reason}</p>
          <div className="flex flex-wrap gap-2">
            {r.kind === "library" && (
              <button
                className="btn btn-danger btn-sm"
                onClick={async () => {
                  await callApi("/api/library", { action: "remove", id: r.ref }).catch(() => undefined);
                  await dismiss(r);
                }}
              >
                <Icon name="trash" size={16} /> {x.reports.remove}
              </button>
            )}
            {r.kind === "post" && (
              <button
                className="btn btn-danger btn-sm"
                onClick={async () => {
                  const [gid, pid] = r.ref.split("/");
                  await deleteDoc(doc(db(), "groups", gid!, "posts", pid!)).catch(() => undefined);
                  await dismiss(r);
                }}
              >
                <Icon name="trash" size={16} /> {x.reports.remove}
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={() => dismiss(r)}>
              {x.reports.keep}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
