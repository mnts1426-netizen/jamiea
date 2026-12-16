"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Markdown } from "@/components/Markdown";
import { Modal } from "@/components/Modal";
import { Empty } from "@/components/ui";
import { addItem, useCol, type Subject } from "@/lib/data";
import { newCard, type Card, type Note } from "@/lib/study";
import { addPost, deleteGroup, leaveGroup, removePost, useGroup, type Post } from "@/lib/groups";
import { useX } from "@/lib/dictionary-extra";
import { report } from "@/lib/reports";

export default function GroupPage() {
  const { id } = useParams<{ id: string }>();
  const x = useX();
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const router = useRouter();
  const { group, posts } = useGroup(id);
  const notes = useCol<Note>("notes").items;
  const cards = useCol<Card>("cards").items;
  const subjects = useCol<Subject>("subjects").items;
  const [text, setText] = useState("");
  const [share, setShare] = useState<"note" | "cards" | null>(null);
  const [save, setSave] = useState<Post | null>(null);
  const [copied, setCopied] = useState(false);
  const myName = String(profile?.name ?? "");

  if (group === undefined) return <p className="animate-pulse text-mute">…</p>;
  if (group === null || !user || !group.members.includes(user.uid))
    return (
      <Empty icon="lock" title={x.groups.notMember}>
        <Link href="/groups" className="btn btn-soft">
          {x.nav.groups}
        </Link>
      </Empty>
    );
  const owner = group.owner === user.uid;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <span className="t-sm text-mute">
            <Link href="/groups" className="text-acc">
              {x.nav.groups}
            </Link>{" "}
            / {group.name}
          </span>
          <h1 className="t-h1">{group.name}</h1>
        </div>
        <form
          className="card flex flex-col gap-3 p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            await addPost(id, { authorName: myName, kind: "text", text: text.trim() });
            setText("");
          }}
        >
          <textarea className="input min-h-20 py-3" value={text} onChange={(e) => setText(e.target.value)} placeholder={x.groups.postPh} maxLength={4000} aria-label={x.groups.postPh} />
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary btn-sm" disabled={!text.trim()}>
              <Icon name="send" size={16} className="rtl:-scale-x-100" /> {x.groups.post}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShare("note")}>
              <Icon name="note" size={16} /> {x.groups.shareNote}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShare("cards")}>
              <Icon name="cards" size={16} /> {x.groups.shareCards}
            </button>
          </div>
        </form>
        {posts.length === 0 && <Empty icon="inbox" title={x.groups.noPosts} />}
        {posts.map((p) => (
          <article key={p.id} className="card flex flex-col gap-3 p-5">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-full bg-acc-soft font-bold text-acc">{p.authorName.slice(0, 1) || "؟"}</span>
              <strong className="flex-1 text-sm">{p.authorName}</strong>
              {p.authorUid !== user.uid && (
                <button
                  className="text-mute hover:text-warm"
                  aria-label={x.reports.report}
                  title={x.reports.report}
                  onClick={async () => {
                    const reason = prompt(x.reports.why);
                    if (reason?.trim()) await report("post", `${id}/${p.id}`, reason.trim(), p.text.slice(0, 120) || p.title || "");
                  }}
                >
                  <Icon name="alert" size={16} />
                </button>
              )}
              {(p.authorUid === user.uid || owner) && (
                <button className="text-mute hover:text-bad" onClick={() => removePost(id, p.id)} aria-label={t.delete}>
                  <Icon name="trash" size={16} />
                </button>
              )}
            </div>
            {p.kind === "text" && <p className="whitespace-pre-wrap text-sm">{p.text}</p>}
            {p.kind === "note" && (
              <div className="rounded-xl bg-bg p-4">
                <strong className="mb-2 block">{p.title}</strong>
                <div className="max-h-72 overflow-y-auto">
                  <Markdown>{p.text}</Markdown>
                </div>
              </div>
            )}
            {p.kind === "cards" && (
              <div className="flex flex-col gap-2 rounded-xl bg-bg p-4">
                <strong>
                  {p.title} · {x.groups.cardsCount.replace("{n}", String(p.cards?.length ?? 0))}
                </strong>
                {(p.cards ?? []).slice(0, 3).map((c, i) => (
                  <span key={i} className="text-sm text-mute">
                    • {c.front}
                  </span>
                ))}
              </div>
            )}
            {p.kind !== "text" && (
              <button className="btn btn-soft btn-sm self-start" onClick={() => setSave(p)}>
                <Icon name="download" size={16} /> {x.groups.saveToMine}
              </button>
            )}
          </article>
        ))}
      </div>

      <aside className="flex flex-col gap-4">
        <div className="card flex flex-col gap-3 p-5">
          <strong>{x.groups.invite}</strong>
          <p className="t-xs text-mute">{x.groups.inviteHint}</p>
          <button
            className="flex items-center justify-between rounded-xl border-2 border-dashed border-acc p-3 font-mono text-xl font-bold tracking-widest text-acc"
            dir="ltr"
            onClick={() => {
              void navigator.clipboard.writeText(group.id);
              setCopied(true);
            }}
          >
            {group.id}
            <Icon name={copied ? "done" : "copy"} size={18} />
          </button>
        </div>
        <div className="card flex flex-col gap-2 p-5">
          <strong>{x.groups.members.replace("{n}", String(group.members.length))}</strong>
          {group.members.map((m) => (
            <span key={m} className="flex items-center gap-2 text-sm">
              <Icon name="user" size={16} className="text-mute" /> {group.names?.[m] ?? "—"} {m === group.owner && <span className="t-xs text-acc">{x.groups.owner}</span>}
            </span>
          ))}
        </div>
        <button
          className="btn btn-ghost text-bad"
          onClick={async () => {
            if (!confirm(owner ? x.groups.confirmDelete : x.groups.confirmLeave)) return;
            await (owner ? deleteGroup(id) : leaveGroup(id));
            router.push("/groups");
          }}
        >
          <Icon name="logout" size={16} /> {owner ? x.groups.delete : x.groups.leave}
        </button>
      </aside>

      {share && (
        <Modal title={share === "note" ? x.groups.shareNote : x.groups.shareCards} onClose={() => setShare(null)}>
          <div className="flex flex-col gap-2">
            {share === "note" &&
              (notes.length ? (
                notes.map((n) => (
                  <button
                    key={n.id}
                    className="rounded-xl border border-line p-3 text-start text-sm hover:border-acc"
                    onClick={async () => {
                      await addPost(id, { authorName: myName, kind: "note", title: n.title, text: n.body.slice(0, 19000) });
                      setShare(null);
                    }}
                  >
                    {n.title}
                  </button>
                ))
              ) : (
                <p className="t-sm text-mute">{x.notes.emptyTitle}</p>
              ))}
            {share === "cards" &&
              subjects
                .filter((s) => cards.some((c) => c.subjectId === s.id))
                .map((s) => {
                  const set = cards.filter((c) => c.subjectId === s.id).slice(0, 200);
                  return (
                    <button
                      key={s.id}
                      className="rounded-xl border border-line p-3 text-start text-sm hover:border-acc"
                      onClick={async () => {
                        await addPost(id, { authorName: myName, kind: "cards", title: s.name, text: "", cards: set.map((c) => ({ front: c.front, back: c.back })) });
                        setShare(null);
                      }}
                    >
                      {s.name} · {x.groups.cardsCount.replace("{n}", String(set.length))}
                    </button>
                  );
                })}
          </div>
        </Modal>
      )}

      {save && (
        <Modal title={x.groups.saveToMine} onClose={() => setSave(null)}>
          <div className="flex flex-col gap-2">
            <p className="t-sm text-mute">{x.groups.pickSubject}</p>
            {subjects.map((s) => (
              <button
                key={s.id}
                className="rounded-xl border border-line p-3 text-start text-sm hover:border-acc"
                onClick={async () => {
                  if (save.kind === "note") await addItem("notes", { subjectId: s.id, title: save.title ?? "", body: save.text, kind: "note" });
                  else await Promise.all((save.cards ?? []).map((c) => addItem("cards", newCard(s.id, c.front, c.back))));
                  setSave(null);
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
