"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Chat, type SavedChat } from "@/components/Chat";
import { Icon } from "@/components/Icon";
import { useMd } from "@/lib/dictionary-media";
import { PageHeader } from "@/components/ui";
import { removeItem, useCol, type FileItem, type Subject } from "@/lib/data";
import { useX } from "@/lib/dictionary-extra";

export default function AssistantPage() {
  return (
    <Suspense>
      <Assistant />
    </Suspense>
  );
}

function Assistant() {
  const x = useX();
  const params = useSearchParams();
  const subjects = useCol<Subject>("subjects").items;
  const allFiles = useCol<FileItem>("files").items;
  const [subjectId, setSubjectId] = useState(params.get("subject") ?? "");
  const [fileIds, setFileIds] = useState<string[]>([]);
  const C = useMd().chats;
  const chats = useCol<SavedChat>("chats", "updatedAt");
  // The conversation on screen: a saved one, or "" for a new one (its id arrives once it is saved).
  const [chatId, setChatId] = useState("");
  const [fresh, setFresh] = useState(0);
  const open = chats.items.find((c) => c.id === chatId);
  const startNew = () => {
    setChatId("");
    setFresh((n) => n + 1);
  };
  const files = allFiles.filter((f) => f.subjectId === subjectId);
  const subject = subjects.find((s) => s.id === subjectId);

  return (
    <div className="flex h-[calc(100dvh-10rem)] flex-col gap-5 md:h-[calc(100dvh-7rem)]">
      <PageHeader title={x.nav.assistant} sub={x.assistant.sub} icon="sparkle" />
      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        <aside className="card flex shrink-0 flex-col gap-3 p-4 lg:w-80">
          <label className="field">
            <span className="field-label">{x.assistant.subject}</span>
            <select
              className="input"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setFileIds([]);
              }}
            >
              <option value="">{x.assistant.general}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {subjectId && (
            <div className="flex min-h-0 flex-col gap-2">
              <span className="field-label">{x.assistant.files}</span>
              <span className="field-hint">{x.assistant.filesHint}</span>
              <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto lg:max-h-none">
                {files.length === 0 && <span className="t-sm text-mute">{x.tools.needFiles}</span>}
                {files.map((f) => {
                  const on = fileIds.includes(f.id);
                  return (
                    <label key={f.id} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm ${on ? "border-acc bg-acc-soft" : "border-line"}`}>
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--acc)]"
                        checked={on}
                        disabled={!on && fileIds.length >= 3}
                        onChange={() => setFileIds(on ? fileIds.filter((i) => i !== f.id) : [...fileIds, f.id])}
                      />
                      <span className="flex-1 truncate">{f.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex min-h-0 flex-col gap-2 border-t border-line pt-3">
            <div className="flex items-center gap-2">
              <span className="field-label flex-1">{C.history}</span>
              <button className="btn btn-soft btn-sm" onClick={startNew}><Icon name="plus" size={16} />{C.newChat}</button>
            </div>
            {!chats.ready ? (
              <div className="skeleton h-9 w-full" />
            ) : chats.items.length === 0 ? (
              <span className="t-xs t-muted">{C.empty}</span>
            ) : (
              <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto lg:max-h-72">
                {chats.items.map((c) => (
                  <li key={c.id} className={`group flex items-center gap-1 rounded-xl ${c.id === chatId ? "bg-acc-soft" : "hover:bg-bg"}`}>
                    <button className="min-w-0 flex-1 truncate px-3 py-2 text-start text-sm" onClick={() => { setChatId(c.id); setFileIds(c.fileIds ?? []); }} aria-current={c.id === chatId}>
                      {c.title || C.untitled}
                    </button>
                    <button className="btn btn-ghost !min-h-8 !px-2" onClick={() => { void removeItem("chats", c.id); if (c.id === chatId) startNew(); }} aria-label={C.remove} title={C.remove}>
                      <Icon name="trash" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-auto rounded-xl bg-bg p-3 t-xs text-mute">{x.assistant.photoTip}</p>
        </aside>
        <div className="card flex min-h-0 flex-1 flex-col p-4">
          <Chat
            key={open ? `chat-${open.id}` : `new-${fresh}-${subjectId}-${fileIds.join()}`}
            subject={subject?.name ?? open?.subject}
            fileIds={fileIds}
            saved={open}
            onSaved={setChatId}
            empty={fileIds.length ? x.assistant.groundedEmpty : undefined}
          />
        </div>
      </div>
    </div>
  );
}
