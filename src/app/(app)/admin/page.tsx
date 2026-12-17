"use client";

import { useCallback, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { AdminInbox } from "@/components/AdminInbox";
import { AdminUsage } from "@/components/AdminUsage";
import { Icon } from "@/components/Icon";
import { callApi } from "@/lib/data";
import { useP } from "@/lib/dictionary-plans";
import { effectivePlan, PLANS, type PlanId } from "@/lib/limits";

type Row = { id: string; name: string; username: string; email: string; plan: string; planUntil: number | null; role: string; status: string };
type List = { users: Row[]; total: number; active: number; pending: number; more: boolean };
type Code = { code: string; kind: "grant" | "discount"; plan: PlanId; days: number | null; percent: number | null; maxUses: number; used: number; expiresAt: number | null; active: boolean };

async function getJson<T>(url: string): Promise<T> {
  const token = await auth().currentUser?.getIdToken();
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await res.text());
  return (await res.json()) as T;
}

/* The owner's and moderators' page: students and their plans, codes (owner), site usage (owner) and the inbox. */
export default function AdminPage() {
  const { t, fmt, locale } = useI18n();
  const A = useP().admin;
  const P = useP();
  const { profile } = useAuth();
  const isOwner = profile?.role === "admin";
  const isStaff = isOwner || profile?.role === "moderator";
  const [list, setList] = useState<List | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [note, setNote] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async (search: string, after?: string) => {
    try {
      const data = await getJson<List>(`/api/admin/users?q=${encodeURIComponent(search)}${after ? `&after=${after}` : ""}`);
      setList((old) => (after && old ? { ...data, users: [...old.users, ...data.users] } : data));
      setNow(Date.now());
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    if (!isStaff) return;
    const id = setTimeout(() => void load(q), q ? 350 : 0);
    return () => clearTimeout(id);
  }, [isStaff, q, load]);

  if (!isStaff) return <p className="text-mute">{t.notAdmin}</p>;

  const act = async (body: Record<string, unknown>) => {
    try {
      await callApi("/api/admin/users", body);
      setNote(A.saved);
      await load(q);
    } catch {
      setNote(A.error);
    }
    setTimeout(() => setNote(""), 2500);
  };
  const date = (ms: number) => new Date(ms).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-GB");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="t-h1">{t.admin}</h1>
      {list && (
        <div className="grid grid-cols-3 gap-3">
          <div className="card p-4"><span className="t-xs t-muted">{t.users}</span><strong className="t-h2 block tabular-nums">{list.total}</strong></div>
          <div className="card p-4"><span className="t-xs t-muted">{t.approved}</span><strong className="t-h2 block tabular-nums text-success">{list.active}</strong></div>
          <div className="card p-4"><span className="t-xs t-muted">{t.pending}</span><strong className="t-h2 block tabular-nums text-warning">{list.pending}</strong></div>
        </div>
      )}
      {isOwner && <AdminUsage />}

      <section className="card flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="t-h3 flex-1">{A.users}</h2>
          {note && <span className="t-sm text-success" role="status">{note}</span>}
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-3 sm:max-w-xs">
            <Icon name="search" size={18} className="t-muted" />
            <input className="min-w-0 flex-1 bg-transparent outline-none" dir="ltr" value={q} onChange={(e) => setQ(e.target.value)} placeholder={A.search} aria-label={A.search} />
          </label>
        </div>
        {error ? (
          <p className="alert alert-error"><Icon name="error" size={18} />{A.error}</p>
        ) : !list ? (
          <div className="skeleton h-40" aria-busy="true" />
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {list.users.map((u) => (
              <UserRow key={u.id} u={u} isOwner={isOwner} onAct={act} until={(ms) => fmt(A.until, { date: date(ms) })} now={now} />
            ))}
            {list.more && (
              <button className="btn btn-ghost mt-3 self-center" onClick={() => void load("", list.users[list.users.length - 1]?.id)}>{A.more}</button>
            )}
          </div>
        )}
      </section>

      {isOwner && <Codes />}
      <AdminInbox />
      <p className="sr-only">{P.title}</p>
    </div>
  );
}

function UserRow({ u, isOwner, onAct, until, now }: { u: Row; isOwner: boolean; onAct: (b: Record<string, unknown>) => Promise<void>; until: (ms: number) => string; now: number }) {
  const P = useP();
  const A = P.admin;
  const [plan, setPlan] = useState<PlanId>((PLANS.includes(u.plan as PlanId) ? u.plan : "free") as PlanId);
  const [days, setDays] = useState(30);
  const inForce = effectivePlan(u.plan, u.planUntil, now);
  const locked = u.role === "admin" || (!isOwner && u.role === "moderator");
  return (
    <div className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 flex-col">
        <strong className="t-sm truncate">{u.name || "—"}</strong>
        <span className="t-xs t-muted truncate" dir="ltr">{u.username || u.email}</span>
        <span className="t-xs t-muted">
          {P.names[inForce]}
          {u.planUntil ? ` · ${u.planUntil > now ? until(u.planUntil) : A.expired}` : ""}
          {u.role !== "student" ? ` · ${A.roles[u.role] ?? u.role}` : ""}
          {u.status !== "approved" ? ` · ${A.statuses[u.status] ?? u.status}` : ""}
        </span>
      </div>
      {!locked && (
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto" value={plan} onChange={(e) => setPlan(e.target.value as PlanId)} aria-label={A.plan}>
            {PLANS.map((p) => <option key={p} value={p}>{P.names[p]}</option>)}
          </select>
          {plan !== "free" && (
            <select className="input !w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label={A.days}>
              {[7, 30, 120, 365, 0].map((d) => <option key={d} value={d}>{d ? `${d}` : A.forever}</option>)}
            </select>
          )}
          <button className="btn btn-soft btn-sm" onClick={() => onAct({ action: "plan", uid: u.id, plan, days: plan === "free" ? 0 : days })}>{A.give}</button>
          {u.status === "approved" ? (
            <button className="btn btn-ghost btn-sm" onClick={() => onAct({ action: "status", uid: u.id, status: "suspended" })}>{A.statuses.suspended}</button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => onAct({ action: "status", uid: u.id, status: "approved" })}>{A.statuses.approved}</button>
          )}
          {isOwner && (
            <select
              className="input !w-auto"
              value={u.role}
              onChange={(e) => void onAct({ action: "role", uid: u.id, role: e.target.value })}
              aria-label={A.role}
            >
              <option value="student">{A.roles.student}</option>
              <option value="moderator">{A.roles.moderator}</option>
            </select>
          )}
        </div>
      )}
    </div>
  );
}

function Codes() {
  const P = useP();
  const A = P.admin;
  const { fmt } = useI18n();
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [error, setError] = useState(false);
  const [form, setForm] = useState({ code: "", kind: "grant" as "grant" | "discount", plan: "premium" as "basic" | "premium", days: 30, percent: 20, maxUses: 100 });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      setCodes((await getJson<{ codes: Code[] }>("/api/admin/codes")).codes);
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => {
    const id = setTimeout(() => void load(), 0);
    return () => clearTimeout(id);
  }, [load]);

  const create = async () => {
    try {
      await callApi("/api/admin/codes", {
        action: "create",
        code: form.code.trim(),
        kind: form.kind,
        plan: form.plan,
        ...(form.kind === "grant" ? { days: form.days } : { percent: form.percent }),
        maxUses: form.maxUses,
      });
      setForm({ ...form, code: "" });
      setMsg(A.saved);
      await load();
    } catch {
      setMsg(A.error);
    }
  };

  return (
    <section className="card flex flex-col gap-4 p-5">
      <div>
        <h2 className="t-h3">{A.codes}</h2>
        <p className="t-sm t-muted">{A.codesSub}</p>
      </div>
      <form className="grid grid-cols-2 gap-3 md:grid-cols-6" onSubmit={(e) => { e.preventDefault(); void create(); }}>
        <label className="field col-span-2"><span className="field-label">{A.codeName}</span>
          <input className="input uppercase" dir="ltr" required minLength={3} maxLength={32} pattern="[A-Za-z0-9_-]+" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        </label>
        <label className="field"><span className="field-label">{A.kind}</span>
          <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as "grant" | "discount" })}>
            <option value="grant">{A.kinds.grant}</option>
            <option value="discount">{A.kinds.discount}</option>
          </select>
        </label>
        <label className="field"><span className="field-label">{A.plan}</span>
          <select className="input" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value as "basic" | "premium" })}>
            <option value="basic">{P.names.basic}</option>
            <option value="premium">{P.names.premium}</option>
          </select>
        </label>
        {form.kind === "grant" ? (
          <label className="field"><span className="field-label">{A.days}</span>
            <input className="input" type="number" min={1} max={365} value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value) })} />
          </label>
        ) : (
          <label className="field"><span className="field-label">{A.percent}</span>
            <input className="input" type="number" min={1} max={100} value={form.percent} onChange={(e) => setForm({ ...form, percent: Number(e.target.value) })} />
          </label>
        )}
        <label className="field"><span className="field-label">{A.maxUses}</span>
          <input className="input" type="number" min={0} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })} />
        </label>
        <button className="btn btn-primary col-span-2 md:col-span-6 md:justify-self-start">{A.create}</button>
      </form>
      {msg && <p className="t-sm" role="status">{msg}</p>}
      {error ? (
        <p className="alert alert-error"><Icon name="error" size={18} />{A.error}</p>
      ) : !codes ? (
        <div className="skeleton h-20" />
      ) : codes.length === 0 ? (
        <p className="t-sm t-muted">{A.noCodes}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {codes.map((c) => (
            <li key={c.code} className="flex flex-wrap items-center gap-3 py-3">
              <code className="t-sm font-semibold" dir="ltr">{c.code}</code>
              <span className="badge badge-neutral">{P.names[c.plan]} · {c.kind === "grant" ? `${c.days}d` : `${c.percent}%`}</span>
              <span className="t-xs t-muted">{fmt(A.uses, { u: c.used, m: c.maxUses || "∞" })}</span>
              <button
                className="btn btn-ghost btn-sm ms-auto"
                onClick={async () => { await callApi("/api/admin/codes", { action: "toggle", code: c.code, active: !c.active }).catch(() => undefined); await load(); }}
              >
                {c.active ? A.disable : A.enable}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
