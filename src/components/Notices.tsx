"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { useP } from "@/lib/dictionary-plans";
import type { PlanId, Quota } from "@/lib/limits";

type Notice = { id: string; kind: "plan" | "quota" | "referral"; days?: number; plan?: PlanId; until?: number | null; quota?: Quota; note?: string };

/** Changes the owner made to this student's account (plan, allowance), shown until the student reads them. */
export function Notices() {
  const { user } = useAuth();
  const { fmt, locale } = useI18n();
  const P = useP();
  const N = P.notice;
  const [items, setItems] = useState<Notice[]>([]);
  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      query(collection(db(), "users", user.uid, "notices"), where("read", "==", false)),
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notice, "id">) }))),
      () => setItems([]),
    );
  }, [user]);
  if (!user || items.length === 0) return null;
  const date = (ms: number) => new Date(ms).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-GB");
  const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
  return (
    <div className="mb-4 flex flex-col gap-2">
      {items.map((n) => {
        const changes = n.quota ? (Object.entries(n.quota) as [keyof Quota, number][]).filter(([, v]) => v) : [];
        return (
          <div key={n.id} className="card flex items-start gap-3 border-acc p-4" role="status">
            <Icon name="bell" size={20} className="mt-0.5 shrink-0 text-acc" />
            <div className="flex flex-1 flex-col gap-1 text-sm">
              {n.kind === "referral" && <span>{fmt(N.referral, { n: n.days ?? 0 })}</span>}
              {n.kind === "plan" && n.plan && (
                <span>{fmt(N.plan, { plan: P.names[n.plan], until: n.until ? fmt(N.until, { date: date(n.until) }) : "" })}</span>
              )}
              {n.kind === "quota" &&
                (changes.length ? (
                  <>
                    <span>{N.quota}</span>
                    <ul className="list-disc ps-5">
                      {changes.map(([k, v]) => (
                        <li key={k}>
                          {N[k]}: <span dir="ltr">{signed(v)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <span>{N.reset}</span>
                ))}
              {n.note && <span className="t-muted">{N.note} {n.note}</span>}
              <Link href="/usage" className="link t-xs self-start">{N.usage}</Link>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => void updateDoc(doc(db(), "users", user.uid, "notices", n.id), { read: true }).catch(() => undefined)}>
              {N.ok}
            </button>
          </div>
        );
      })}
    </div>
  );
}
