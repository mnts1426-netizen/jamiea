"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth, useI18n, type Profile } from "@/components/Providers";
import { AdminInbox } from "@/components/AdminInbox";

type Row = Profile & { id: string };

export default function AdminPage() {
  const { t } = useI18n();
  const { profile } = useAuth();
  const [users, setUsers] = useState<Row[]>([]);
  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    const q = query(collection(db(), "users"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => setUsers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Profile) }))));
  }, [isAdmin]);

  if (!isAdmin) return <p className="text-mute">{t.notAdmin}</p>;

  const set = (id: string, data: Partial<Profile>) => updateDoc(doc(db(), "users", id), data);
  const active = users.filter((u) => u.status === "approved").length;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">{t.admin}</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <div className="card p-5">
          <span className="text-sm text-mute">{t.users}</span>
          <strong className="block text-3xl">{users.length}</strong>
        </div>
        <div className="card p-5">
          <span className="text-sm text-mute">{t.approved}</span>
          <strong className="block text-3xl text-ok">{active} / 1000</strong>
        </div>
        <div className="card p-5">
          <span className="text-sm text-mute">{t.pending}</span>
          <strong className="block text-3xl text-warm">{users.filter((u) => u.status === "pending").length}</strong>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-line text-start text-mute">
              <th className="p-4 text-start font-medium">{t.fullName}</th>
              <th className="p-4 text-start font-medium">{t.username} / {t.email}</th>
              <th className="p-4 text-start font-medium">{t.plan}</th>
              <th className="p-4 text-start font-medium" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0">
                <td className="p-4 font-medium">{u.name || "—"}</td>
                <td className="p-4" dir="ltr">
                  {u.username || u.email}
                </td>
                <td className="p-4">
                  <select
                    className="rounded-lg border border-line bg-card px-2 py-1.5"
                    value={u.plan}
                    onChange={(e) => set(u.id, { plan: e.target.value as Profile["plan"] })}
                    aria-label={t.plan}
                  >
                    <option value="free">{t.planFree}</option>
                    <option value="basic">{t.planBasic}</option>
                    <option value="premium">{t.planPremium}</option>
                  </select>
                </td>
                <td className="p-4 text-end">
                  {u.role === "admin" ? null : u.status === "approved" ? (
                    <button className="btn btn-ghost !min-h-9" onClick={() => set(u.id, { status: "suspended" })}>
                      {t.suspend}
                    </button>
                  ) : (
                    <button className="btn btn-primary !min-h-9" onClick={() => set(u.id, { status: "approved" })}>
                      {t.approve}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AdminInbox />
    </div>
  );
}
