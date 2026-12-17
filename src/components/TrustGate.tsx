"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { useTr } from "@/lib/dictionary-trust";
import { LEGAL_VERSION, SIGNUP_ACCEPT_KEY } from "@/lib/legal";
import { USERNAME_DOMAIN } from "@/lib/access";
import { trapFocus } from "@/components/Modal";

type State = "loading" | "ok" | "ask";

/** Asks every signed-in student, once per terms version, to accept the terms and privacy policy and
 *  confirm they are 18 or older. Nothing else on the page can be used until they do. */
export function LegalGate() {
  const { user } = useAuth();
  const T = useTr().gate;
  const { t } = useI18n();
  const [state, setState] = useState<State>("loading");
  const [agree, setAgree] = useState(false);
  const [age, setAge] = useState(false);
  const [ai, setAi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!user) return;
    const ref = doc(db(), "users", user.uid, "prefs", "legal");
    return onSnapshot(
      ref,
      (s) => {
        if (s.data()?.version === LEGAL_VERSION) return setState("ok");
        // Just ticked on the sign-up form: save it without asking a second time.
        if (sessionStorage.getItem(SIGNUP_ACCEPT_KEY) === LEGAL_VERSION) {
          sessionStorage.removeItem(SIGNUP_ACCEPT_KEY);
          void setDoc(ref, { version: LEGAL_VERSION, age18: true, at: Date.now(), via: "signup" }).catch(() => setState("ask"));
          return;
        }
        setState("ask");
      },
      () => setState("ok"), // a rules or network failure must not lock the student out
    );
  }, [user]);

  if (state !== "ask" || !user) return null;
  const accept = async () => {
    setBusy(true);
    setError(false);
    try {
      await setDoc(doc(db(), "users", user.uid, "prefs", "legal"), { version: LEGAL_VERSION, age18: true, at: Date.now(), via: "gate" });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="legal-title" ref={trapFocus} tabIndex={-1} className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-t-3xl bg-card p-6 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:pb-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-primary-soft text-primary"><Icon name="shield" size={20} /></span>
          <h2 id="legal-title" className="t-h3">{T.title}</h2>
        </div>
        <p className="t-md text-text-2">{T.body}</p>
        <div className="flex gap-4">
          <Link href="/terms" target="_blank" className="link t-sm">{t.land.terms}</Link>
          <Link href="/privacy" target="_blank" className="link t-sm">{t.land.privacy}</Link>
        </div>
        <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />{T.agree}</label>
        <label className="check"><input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />{T.age}</label>
        <label className="check"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} />{T.ai}</label>
        {error && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{T.error}</div>}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary flex-1" disabled={!agree || !age || !ai || busy} onClick={() => void accept()}>
            {busy && <span className="spinner" />}{T.accept}
          </button>
          <button className="btn btn-ghost" onClick={() => signOut(auth())}>{T.signOut}</button>
        </div>
      </div>
    </div>
  );
}

/** A reminder, for username accounts with no recovery code saved, to save one. "Later" hides it for a week. */
export function RecoveryReminder() {
  const { user } = useAuth();
  const R = useTr().remind;
  const [show, setShow] = useState(false);
  const usernameAccount = Boolean(user?.email?.endsWith(`@${USERNAME_DOMAIN}`));

  useEffect(() => {
    if (!user || !usernameAccount) return;
    if (Number(localStorage.getItem("recoveryLater") ?? 0) > Date.now()) return;
    return onSnapshot(doc(db(), "users", user.uid, "prefs", "recovery"), (s) => setShow(!s.data()?.hash), () => setShow(false));
  }, [user, usernameAccount]);

  if (!show) return null;
  return (
    <div className="alert alert-warning flex-wrap" role="status">
      <Icon name="alert" size={18} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="t-sm">{R.title}</strong>
        <span className="t-sm">{R.body}</span>
      </div>
      <div className="flex gap-2">
        <Link href="/account" className="btn btn-soft btn-sm">{R.action}</Link>
        <button className="btn btn-ghost btn-sm" onClick={() => { localStorage.setItem("recoveryLater", String(Date.now() + 7 * 864e5)); setShow(false); }}>{R.later}</button>
      </div>
    </div>
  );
}

/** The short "AI can be wrong" line under an AI answer. */
export function AiNote({ className = "mt-3" }: { className?: string }) {
  return <p className={`t-xs t-muted ${className}`}>{useTr().aiNote}</p>;
}
