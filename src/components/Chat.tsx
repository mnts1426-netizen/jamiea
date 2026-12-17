"use client";

import { useEffect, useRef, useState } from "react";
import { serverTimestamp } from "firebase/firestore";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Markdown } from "@/components/Markdown";
import { Modal } from "@/components/Modal";
import { FilePicker } from "@/components/SubjectExtras";
import { usePlay } from "@/lib/dictionary-play";
import { addItem, streamChat, updateItem, useCol, type FileItem } from "@/lib/data";
import { isAudio } from "@/lib/fileTypes";
import { shrinkImage } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";
import { useTr } from "@/lib/dictionary-trust";
import { useMd } from "@/lib/dictionary-media";

/** A PDF or text file from the device, sent with each message of this chat (not saved). Base64 grows it by a third. */
const MAX_DOC = 3 * 1024 * 1024;
type Doc = { data: string; type: "application/pdf" | "text/plain"; name: string };
const readDoc = (f: File): Promise<Doc> =>
  new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok({ data: String(r.result).split(",")[1] ?? "", type: f.type === "application/pdf" ? "application/pdf" : "text/plain", name: f.name });
    r.onerror = () => fail(r.error);
    r.readAsDataURL(f);
  });

export type Msg = { role: "user" | "assistant"; content: string; image?: string };
/** A saved conversation, in users/{uid}/chats. Photos are not kept, only the words. */
export type SavedChat = { id: string; title: string; subject?: string; fileIds?: string[]; mode?: "normal" | "tutor"; msgs: Msg[]; updatedAt?: unknown };

/** The study chat: general questions, questions answered from chosen files, and photos of problems to solve. */
export function Chat({
  subject,
  fileIds = [],
  empty,
  starters = [],
  saved,
  onSaved,
}: {
  subject?: string;
  fileIds?: string[];
  empty?: string;
  starters?: string[];
  /** A conversation to carry on; without it a new one starts and is saved after the first answer. */
  saved?: SavedChat;
  onSaved?: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  const x = useX();
  const C = useMd().chats;
  const aiNote = useTr().aiNote;
  const allFiles = useCol<FileItem>("files").items.filter((f) => !isAudio(f.contentType));
  const [attached, setAttached] = useState<string[]>(saved?.fileIds?.length ? saved.fileIds : fileIds);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [tutor, setTutor] = useState(saved?.mode === "tutor");
  const TU = usePlay().tutor;
  const [menu, setMenu] = useState(false);
  const [picking, setPicking] = useState(false);
  const pickDoc = useRef<HTMLInputElement>(null);
  const [msgs, setMsgs] = useState<Msg[]>(saved?.msgs ?? []);
  const chatId = useRef(saved?.id);
  const [input, setInput] = useState("");
  const [image, setImage] = useState<{ data: string; type: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const pick = useRef<HTMLInputElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: busy ? "auto" : "smooth", block: "end" });
  }, [msgs, busy]);

  const persist = async (all: Msg[]) => {
    const data = {
      title: (all.find((m) => m.role === "user")?.content ?? "").slice(0, 80),
      subject: subject ?? "",
      fileIds: attached,
      mode: tutor ? "tutor" : "normal",
      msgs: all.slice(-40).map(({ role, content }) => ({ role, content: content.slice(0, 12000) })),
      updatedAt: serverTimestamp(),
    };
    try {
      if (chatId.current) await updateItem("chats", chatId.current, data);
      else {
        const ref = await addItem("chats", data);
        chatId.current = ref.id;
        onSaved?.(ref.id);
      }
    } catch {}
  };

  const send = async (typed?: string) => {
    const text = typed ?? (input.trim() || (image ? x.solveThis : ""));
    if (!text || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: text, image: image ? `data:${image.type};base64,${image.data}` : undefined }];
    setMsgs(next);
    setInput("");
    const img = image;
    setImage(null);
    setBusy(true);
    setError("");
    try {
      const reply = await streamChat(
        { messages: next.slice(-20).map(({ role, content }) => ({ role, content })), locale, subject, fileIds: attached, image: img ?? undefined, doc: doc ?? undefined, mode: tutor ? "tutor" : "normal" },
        (sofar) => setMsgs([...next, { role: "assistant", content: sofar }]),
      );
      const all: Msg[] = [...next, { role: "assistant", content: reply }];
      setMsgs(all);
      void persist(all);
    } catch {
      // Whatever was written before a failure stays on screen; only an empty answer shows the error.
      setMsgs((cur) => (cur.length > next.length ? cur : next));
      setError(t.aiError);
    } finally {
      setBusy(false);
    }
  };

  const choose = (k: "photo" | "device" | "mine") => {
    setMenu(false);
    if (k === "photo") pick.current?.click();
    else if (k === "device") pickDoc.current?.click();
    else setPicking(true);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        {msgs.length === 0 && <p className="rounded-2xl bg-bg p-4 text-sm text-mute">{empty ?? t.chatEmpty}</p>}
        {msgs.length === 0 && starters.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {starters.map((q) => (
              <button key={q} type="button" className="btn btn-soft btn-sm" onClick={() => void send(q)} disabled={busy}>{q}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex max-w-[85%] flex-col gap-2 self-start rounded-2xl rounded-ss-sm bg-acc px-4 py-3 text-sm text-acc-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {m.image && <img src={m.image} alt="" className="max-h-48 rounded-xl" />}
              {m.content}
            </div>
          ) : (
            <div key={i} className="rounded-2xl bg-bg p-4">
              <Markdown>{m.content}</Markdown>
            </div>
          ),
        )}
        {busy && msgs[msgs.length - 1]?.role !== "assistant" && <p className="animate-pulse text-sm text-mute">{t.working}</p>}
        {error && <p className="text-sm text-bad">{error}</p>}
        <div ref={end} />
      </div>
      {(attached.length > 0 || doc) && (
        <div className="flex flex-wrap items-center gap-2">
          {attached.map((id) => {
            const name = allFiles.find((f) => f.id === id)?.name ?? "…";
            return (
              <span key={id} className="badge badge-primary max-w-60">
                <Icon name="file" size={14} />
                <span className="truncate">{name}</span>
                <button type="button" onClick={() => setAttached(attached.filter((a) => a !== id))} aria-label={C.removeFile.replace("{name}", name)}>
                  <Icon name="x" size={14} />
                </button>
              </span>
            );
          })}
          {doc && (
            <span className="badge badge-primary max-w-60" title={C.deviceNote}>
              <Icon name="file" size={14} />
              <span className="truncate">{doc.name}</span>
              <button type="button" onClick={() => setDoc(null)} aria-label={C.removeFile.replace("{name}", doc.name)}>
                <Icon name="x" size={14} />
              </button>
            </span>
          )}
        </div>
      )}
      <label className="check t-xs t-muted self-start" title={TU.hint}>
        <input type="checkbox" checked={tutor} onChange={(e) => setTutor(e.target.checked)} />
        <Icon name="bulb" size={14} />
        <span><strong className="text-text">{TU.label}</strong> · {TU.hint}</span>
      </label>
      {picking && (
        <Modal title={C.mine} onClose={() => setPicking(false)}>
          <FilePicker
            files={allFiles}
            cta={C.use}
            onPick={(ids) => {
              setAttached(ids);
              setPicking(false);
            }}
          />
        </Modal>
      )}
      {image && (
        <div className="flex items-center gap-2 rounded-xl bg-bg p-2 text-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:${image.type};base64,${image.data}`} alt="" className="h-12 rounded-lg" />
          <span className="flex-1 text-mute">{x.photoReady}</span>
          <button onClick={() => setImage(null)} aria-label={t.delete} className="text-mute">
            <Icon name="x" size={16} />
          </button>
        </div>
      )}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <div className="relative">
          <button type="button" className="btn btn-ghost !px-3" onClick={() => setMenu(!menu)} aria-label={C.attach} title={C.attach} aria-expanded={menu} aria-haspopup="menu">
            <Icon name="plus" size={18} />
          </button>
          {menu && (
            <div role="menu" className="card absolute bottom-full start-0 z-20 mb-2 flex w-64 flex-col p-1 shadow-lg">
              {(
                [
                  { key: "photo", icon: "image", label: C.photo },
                  { key: "device", icon: "file", label: C.device },
                  { key: "mine", icon: "book", label: C.mine },
                ] as const
              ).map((o) => (
                <button
                  key={o.label}
                  type="button"
                  role="menuitem"
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-start text-sm hover:bg-bg"
                  onClick={() => choose(o.key)}
                >
                  <Icon name={o.icon} size={18} className="text-mute" />
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <input
          ref={pickDoc}
          type="file"
          accept="application/pdf,text/plain,.txt,.md"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setError("");
            if (!(f.type === "application/pdf" || f.type.startsWith("text/") || /\.(txt|md)$/i.test(f.name))) return setError(C.badType);
            if (f.size > MAX_DOC) return setError(C.tooBig);
            setDoc(await readDoc(f).catch(() => null));
          }}
        />
        <input
          ref={pick}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) setImage(await shrinkImage(f).catch(() => null));
          }}
        />
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.chatPlaceholder} aria-label={t.chatPlaceholder} />
        <button className="btn btn-primary !px-3" disabled={busy || (!input.trim() && !image)} aria-label={t.send}>
          <Icon name="send" size={18} className="rtl:-scale-x-100" />
        </button>
      </form>
      <p className="t-xs t-muted text-center">{aiNote}</p>
    </div>
  );
}
