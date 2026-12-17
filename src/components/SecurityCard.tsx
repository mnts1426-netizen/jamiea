"use client";

import { useState } from "react";
import { EmailAuthProvider, reauthenticateWithCredential, signOut, updatePassword } from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { auth } from "@/lib/firebase";
import { USERNAME_DOMAIN } from "@/lib/access";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { useTr } from "@/lib/dictionary-trust";

/** "My account" security: change password, sign out of every device, and two-step verification (soon). */
export function SecurityCard() {
  const { user } = useAuth();
  const { t } = useI18n();
  const A = useTr().account;
  const usernameAccount = Boolean(user?.email?.endsWith(`@${USERNAME_DOMAIN}`));
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [pwState, setPwState] = useState<"" | "busy" | "done" | "wrong" | "weak" | "error">("");
  const [armed, setArmed] = useState(false);
  const [outState, setOutState] = useState<"" | "busy" | "done" | "error">("");

  const change = async () => {
    const u = auth().currentUser;
    if (!u?.email) return;
    if (next.length < 6) return setPwState("weak");
    setPwState("busy");
    try {
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, current));
      await updatePassword(u, next);
      setCurrent("");
      setNext("");
      setPwState("done");
    } catch (e) {
      const code = e instanceof FirebaseError ? e.code : "";
      setPwState(code === "auth/wrong-password" || code === "auth/invalid-credential" ? "wrong" : code === "auth/weak-password" ? "weak" : "error");
    }
  };

  const signOutAll = async () => {
    if (!armed) return setArmed(true);
    setOutState("busy");
    try {
      const token = await auth().currentUser?.getIdToken();
      const res = await fetch("/api/account/signout-all", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      setOutState("done");
      setTimeout(() => void signOut(auth()), 2500);
    } catch {
      setOutState("error");
      setArmed(false);
    }
  };

  return (
    <section className="card flex flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><Icon name="shield" size={20} /></span>
        <h2 className="t-h3 self-center">{A.security}</h2>
      </div>

      {usernameAccount ? (
        <form className="flex flex-col gap-3" noValidate onSubmit={(e) => { e.preventDefault(); void change(); }}>
          <p className="t-md font-medium">{A.changePw}</p>
          {/* A hidden username field lets password managers save the new password against the right account. */}
          <input type="text" className="hidden" autoComplete="username" value={user?.email?.split("@")[0] ?? ""} readOnly />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="field">
              <span>{A.currentPw}</span>
              <input className="input" type="password" dir="ltr" value={current} onChange={(e) => { setCurrent(e.target.value); setPwState(""); }} autoComplete="current-password" />
            </label>
            <label className="field">
              <span>{A.newPw}</span>
              <input className="input" type="password" dir="ltr" value={next} onChange={(e) => { setNext(e.target.value); setPwState(""); }} autoComplete="new-password" />
              <span className="field-hint">{t.passwordHint}</span>
            </label>
          </div>
          {pwState === "done" && <div className="alert alert-success" role="status"><Icon name="success" size={18} />{A.changed}</div>}
          {(pwState === "wrong" || pwState === "weak" || pwState === "error") && (
            <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{pwState === "wrong" ? A.wrongPw : pwState === "weak" ? t.weakPassword : A.pwError}</div>
          )}
          <button className="btn btn-soft self-start" disabled={!current || !next || pwState === "busy"}>
            {pwState === "busy" && <span className="spinner" aria-hidden />}{A.change}
          </button>
        </form>
      ) : (
        <p className="t-sm t-muted">{A.googleOnly}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="min-w-0 flex-1">
          <p className="t-md font-medium">{A.signOutAll}</p>
          <p className="t-sm t-muted">{A.signOutAllSub}</p>
        </div>
        <button className={`btn ${armed ? "btn-danger" : "btn-soft"}`} onClick={() => void signOutAll()} disabled={outState === "busy" || outState === "done"}>
          {outState === "busy" ? <span className="spinner" aria-hidden /> : <Icon name="logout" size={18} />}{armed && outState !== "done" ? A.confirm : A.signOutAll}
        </button>
      </div>
      {outState === "done" && <div className="alert alert-success" role="status"><Icon name="success" size={18} />{A.done}</div>}
      {outState === "error" && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{A.error}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="min-w-0 flex-1">
          <p className="t-md font-medium">{A.twoFactor}</p>
          <p className="t-sm t-muted">{A.twoFactorSoon}</p>
        </div>
        <span className="badge badge-neutral">{A.soon}</span>
      </div>
    </section>
  );
}
