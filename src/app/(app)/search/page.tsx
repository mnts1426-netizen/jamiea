"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/ui";
import { useCol, type FileItem, type Subject, type Task } from "@/lib/data";
import type { Card, Note } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";

export default function SearchPage() {
  return (
    <Suspense>
      <Search />
    </Suspense>
  );
}

/** Arabic search that ignores diacritics and the usual alef / taa marbuta / yaa spelling differences. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

type Hit = { key: string; icon: IconName; title: string; sub: string; href: string; snippet?: string };

function Search() {
  const x = useX();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const subjects = useCol<Subject>("subjects").items;
  const files = useCol<FileItem & { keywords?: string[] }>("files").items;
  const notes = useCol<Note>("notes").items;
  const cards = useCol<Card>("cards").items;
  const tasks = useCol<Task>("tasks").items;
  const name = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const n = norm(q.trim());

  const snippet = (text: string) => {
    const i = norm(text).indexOf(n);
    if (i < 0) return undefined;
    return (i > 40 ? "…" : "") + text.slice(Math.max(0, i - 40), i + 80) + "…";
  };

  const hits: Hit[] = !n
    ? []
    : [
        ...subjects.filter((s) => norm(`${s.name} ${s.code ?? ""}`).includes(n)).map((s) => ({ key: `s${s.id}`, icon: "book" as IconName, title: s.name, sub: x.search.subject, href: `/subjects/${s.id}` })),
        ...files
          .filter((f) => norm(`${f.name} ${(f.keywords ?? []).join(" ")}`).includes(n))
          .map((f) => ({
            key: `f${f.id}`,
            icon: "file" as IconName,
            title: f.name,
            sub: `${x.search.file} · ${name(f.subjectId)}`,
            href: `/subjects/${f.subjectId}`,
            snippet: norm(f.name).includes(n) ? undefined : `${x.search.inside}: ${(f.keywords ?? []).filter((k) => norm(k).includes(n)).join("، ")}`,
          })),
        ...notes
          .filter((m) => norm(`${m.title} ${m.body}`).includes(n))
          .map((m) => ({ key: `n${m.id}`, icon: "note" as IconName, title: m.title, sub: `${x.search.note} · ${name(m.subjectId)}`, href: `/subjects/${m.subjectId}`, snippet: snippet(m.body) })),
        ...cards
          .filter((c) => norm(`${c.front} ${c.back}`).includes(n))
          .map((c) => ({ key: `c${c.id}`, icon: "cards" as IconName, title: c.front, sub: `${x.search.card} · ${name(c.subjectId)}`, href: `/subjects/${c.subjectId}`, snippet: c.back })),
        ...tasks.filter((t) => norm(t.title).includes(n)).map((t) => ({ key: `t${t.id}`, icon: "check" as IconName, title: t.title, sub: x.search.task, href: "/tasks" })),
      ];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={x.search.title} sub={x.search.sub} icon="search" />
      <label className="flex h-14 items-center gap-3 rounded-2xl border border-line bg-card px-4">
        <Icon name="search" size={20} className="text-mute" />
        <input autoFocus className="flex-1 bg-transparent outline-none" value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.search.placeholder} aria-label={x.search.placeholder} />
      </label>
      {n && !hits.length && <Empty icon="search" title={x.search.none} sub={x.search.noneSub} />}
      <div className="flex flex-col gap-2">
        {hits.map((h) => (
          <Link key={h.key} href={h.href} className="card card-hover flex items-start gap-3 p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-acc-soft text-acc">
              <Icon name={h.icon} size={18} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <strong className="truncate">{h.title}</strong>
              <span className="t-xs text-mute">{h.sub}</span>
              {h.snippet && <span className="mt-1 line-clamp-2 t-sm text-mute">{h.snippet}</span>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
