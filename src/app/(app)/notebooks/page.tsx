"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { useCol, type FileItem, type Subject } from "@/lib/data";
import { createNotebook, deleteNotebook, type Notebook, type Paper } from "@/lib/notebooks";
import { trapFocus } from "@/components/Modal";

export default function NotebooksPage() {
  const { t, fmt } = useI18n();
  const N = t.nb;
  const { user } = useAuth();
  const router = useRouter();
  const subjects = useCol<Subject>("subjects").items;
  const files = useCol<FileItem>("files").items;
  const pdfs = useMemo(() => files.filter((f) => f.contentType === "application/pdf"), [files]);
  const [items, setItems] = useState<Notebook[] | null>(null);
  const [error, setError] = useState(false);
  const [dialog, setDialog] = useState<"" | "new" | "pdf">("");
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [paper, setPaper] = useState<Paper>("lined");
  const [fileId, setFileId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      query(collection(db(), "users", user.uid, "notebooks"), orderBy("updatedAt", "desc")),
      (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Notebook)),
      () => setError(true),
    );
  }, [user]);

  const subjectName = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const openDialog = (kind: "new" | "pdf") => {
    setTitle("");
    setSubjectId("");
    setPaper("lined");
    setFileId(pdfs[0]?.id ?? "");
    setDialog(kind);
  };

  const create = async () => {
    setBusy(true);
    try {
      const file = pdfs.find((f) => f.id === fileId);
      const ref = await createNotebook(
        dialog === "pdf" && file
          ? { title: title.trim() || file.name.replace(/\.pdf$/i, ""), subjectId: file.subjectId, paper: "blank", kind: "pdf", fileId: file.id, pages: 1 }
          : { title: title.trim(), subjectId: subjectId || "", paper, kind: "blank", pages: 1 },
      );
      router.push(`/notebooks/${ref.id}`);
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="t-h1">{N.title}</h1>
          <p className="t-md t-muted mt-1 max-w-2xl">{N.sub}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-soft" onClick={() => openDialog("pdf")}><Icon name="file" size={18} />{N.annotate}</button>
          <button className="btn btn-primary" onClick={() => openDialog("new")}><Icon name="plus" size={18} />{N.new}</button>
        </div>
      </div>

      {error && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{t.acct.error}</div>}

      {items === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="card flex flex-col gap-3 p-4"><div className="skeleton aspect-[1/1.2]" /><div className="skeleton h-4 w-2/3" /></div>)}
        </div>
      ) : items.length === 0 ? (
        <div className="card"><div className="state">
          <div className="state-icon bg-primary-soft text-primary"><Icon name="notebook" size={28} /></div>
          <p className="t-md t-muted max-w-sm">{N.empty}</p>
          <button className="btn btn-primary" onClick={() => openDialog("new")}><Icon name="plus" size={18} />{N.new}</button>
        </div></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((nb) => (
            <div key={nb.id} className="card group relative flex flex-col gap-3 p-4 transition-shadow hover:shadow-md">
              <Link href={`/notebooks/${nb.id}`} className="flex flex-col gap-3">
                <div className={`paper paper-${nb.paper} grid aspect-[1/1.2] place-items-center rounded-md border border-border`}>
                  {nb.kind === "pdf" && <span className="badge badge-error"><Icon name="file" size={14} />{N.pdf}</span>}
                </div>
                <div className="min-w-0">
                  <p className="t-md truncate font-semibold">{nb.title || N.namePlaceholder}</p>
                  <p className="t-xs t-muted truncate">{[subjectName(nb.subjectId), fmt(N.pages, { n: nb.pages })].filter(Boolean).join(" · ")}</p>
                </div>
              </Link>
              <button
                className="btn btn-text btn-icon absolute end-2 top-2 opacity-0 group-hover:opacity-100 focus:opacity-100"
                aria-label={N.delete}
                title={N.delete}
                onClick={() => confirm(N.deleteConfirm) && deleteNotebook(nb.id).catch(() => setError(true))}
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {dialog && (
        <div className="overlay" onClick={() => !busy && setDialog("")}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="nb-title" ref={trapFocus} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-border p-5"><h3 id="nb-title" className="t-h3">{dialog === "pdf" ? N.annotate : N.new}</h3></div>
            <div className="flex flex-col gap-4 p-5">
              {dialog === "pdf" ? (
                pdfs.length === 0 ? <p className="t-md t-muted">{N.noPdf}</p> : (
                  <label className="field"><span>{N.pdfFile}</span>
                    <select className="input" value={fileId} onChange={(e) => setFileId(e.target.value)}>
                      {pdfs.map((f) => <option key={f.id} value={f.id}>{f.name}{subjectName(f.subjectId) ? ` · ${subjectName(f.subjectId)}` : ""}</option>)}
                    </select>
                  </label>
                )
              ) : (
                <>
                  <label className="field"><span>{N.name}</span>
                    <input className="input" value={title} maxLength={80} placeholder={N.namePlaceholder} onChange={(e) => setTitle(e.target.value)} autoFocus />
                  </label>
                  <label className="field"><span>{N.subject}</span>
                    <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                      <option value="">{N.noSubject}</option>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </label>
                  <div className="flex flex-col gap-2">
                    <span className="t-sm font-medium">{N.paper}</span>
                    <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={N.paper}>
                      {(Object.keys(N.papers) as Paper[]).map((p) => (
                        <button key={p} role="radio" aria-checked={paper === p} onClick={() => setPaper(p)}
                          className={`flex flex-col items-center gap-1 rounded-md border p-2 ${paper === p ? "border-primary ring-2 ring-primary" : "border-border"}`}>
                          <span className={`paper paper-${p} block aspect-[1/1.2] w-full rounded-sm border border-border`} />
                          <span className="t-xs">{N.papers[p]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-border p-5">
              <button className="btn btn-ghost" onClick={() => setDialog("")} disabled={busy}>{N.cancel}</button>
              <button className="btn btn-primary" onClick={create} disabled={busy || (dialog === "pdf" && !fileId)}>{busy && <span className="spinner" aria-hidden />}{N.create}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
