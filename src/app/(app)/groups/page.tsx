"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/ui";
import { createGroup, joinGroup, useMyGroups } from "@/lib/groups";
import { useX } from "@/lib/dictionary-extra";

export default function GroupsPage() {
  const x = useX();
  const { profile } = useAuth();
  const router = useRouter();
  const groups = useMyGroups();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const myName = String(profile?.name ?? "");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={x.nav.groups} sub={x.groups.sub} icon="users" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <form
          className="card flex flex-col gap-3 p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const id = await createGroup(name.trim(), myName);
            router.push(`/groups/${id}`);
          }}
        >
          <strong>{x.groups.create}</strong>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={x.groups.namePh} maxLength={80} aria-label={x.groups.namePh} />
          <button className="btn btn-primary self-start">
            <Icon name="plus" size={18} /> {x.groups.create}
          </button>
        </form>
        <form
          className="card flex flex-col gap-3 p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            try {
              const id = await joinGroup(code, myName);
              router.push(`/groups/${id}`);
            } catch {
              setError(x.groups.badCode);
            }
          }}
        >
          <strong>{x.groups.join}</strong>
          <input className="input uppercase" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" maxLength={6} aria-label={x.groups.code} />
          {error && <span className="field-error">{error}</span>}
          <button className="btn btn-soft self-start">{x.groups.join}</button>
        </form>
      </div>
      {groups.length === 0 ? (
        <Empty icon="users" title={x.groups.none} sub={x.groups.noneSub} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <Link key={g.id} href={`/groups/${g.id}`} className="card card-hover flex flex-col gap-2 p-5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-acc-soft text-acc">
                <Icon name="users" size={20} />
              </span>
              <strong className="t-lg">{g.name}</strong>
              <span className="t-sm text-mute">{x.groups.members.replace("{n}", String(g.members.length))}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
