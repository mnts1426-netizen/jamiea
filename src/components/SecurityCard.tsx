"use client";

import { useState } from "react";
import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, updatePassword } from "firebase/auth";
import { deviceId } from "@/lib/deviceId";
import { FirebaseError } from "firebase/app";
import { auth } from "@/lib/firebase";
import { USERNAME_DOMAIN } from "@/lib/access";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { useTr } from "@/lib/dictionary-trust";

/** "My account" security: change password, sign out of every device, and two-step verification (soon). */
export function SecurityCard() {
  const { user, profile } = useAuth();
  const { t } = useI18n();
  const A = useTr().account;
  const usernameAccount = Boolean(user?.email?.endsWith(`@${USERNAME_DOMAIN}`));
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [pwState, setPwState] = useState<"" | "busy" | "done" | "wrong" | "weak" | "error">("");
  const [outPw, setOutPw] = useState("");
  const [outState, setOutState] = useState<"" | "busy" | "done" | "error" | "wrong">("");
  const [claiming, setClaiming] = useState(false);
  const isMain = !!profile?.primaryDevice && typeof window !== "undefined" && profile.primaryDevice === deviceId();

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

  /** Proves it is the student: the password again, or Google's sign-in window. */
  const prove = async () => {
    const u = auth().currentUser;
    if (!u) throw new Error("signed out");
    if (usernameAccount) await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, outPw));
    else await reauthenticateWithPopup(u, new GoogleAuthProvider());
  };
  const post = async (url: string, body: unknown) => {
    const token = await auth().currentUser?.getIdToken(true);
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(String(res.status));
  };
  const failed = (e: unknown) => {
    const code = e instanceof FirebaseError ? e.code : "";
    setOutState(code === "auth/wrong-password" || code === "auth/invalid-credential" ? "wrong" : "error");
  };

  // Signs every other device out, then signs this one in again so it stays in.
  const signOutOthers = async () => {
    setOutState("busy");
    try {
      if (usernameAccount) await prove();
      await post("/api/account/signout-all", { deviceId: deviceId() });
      await new Promise((r) => setTimeout(r, 1500));
      await prove();
      setOutPw("");
      setOutState("done");
    } catch (e) {
      failed(e);
    }
  };

  // Makes this device the main one (for a lost or changed main device), after proving it is the student.
  const claim = async () => {
    setOutState("busy");
    try {
      await prove();
      await post("/api/account/device", { action: "claim", deviceId: deviceId() });
      setOutPw("");
      setClaiming(false);
      setOutState("");
    } catch (e) {
      failed(e);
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

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        {isMain || claiming ? (
          <>
            <div>
              <p className="t-md font-medium">{claiming ? A.makeMain : A.signOutAll}</p>
              <p className="t-sm t-muted">{claiming ? A.makeMainSub : A.signOutAllSub}</p>
            </div>
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void (claiming ? claim() : signOutOthers());
              }}
            >
              {usernameAccount && (
                <label className="field min-w-48 flex-1">
                  <span>{A.currentPw}</span>
                  <input className="input" type="password" dir="ltr" value={outPw} onChange={(e) => { setOutPw(e.target.value); setOutState(""); }} autoComplete="current-password" />
                </label>
              )}
              <button className={`btn ${claiming ? "btn-soft" : "btn-danger"}`} disabled={outState === "busy" || (usernameAccount && !outPw)}>
                {outState === "busy" ? <span className="spinner" aria-hidden /> : <Icon name={claiming ? "phone" : "logout"} size={18} />}
                {claiming ? A.makeMainBtn : A.signOutAll}
              </button>
              {claiming && <button type="button" className="btn btn-ghost" onClick={() => setClaiming(false)}>{A.cancel}</button>}
            </form>
          </>
        ) : (
          <p className="t-sm t-muted">
            {A.notMain}{" "}
            <button className="link" onClick={() => { setClaiming(true); setOutState(""); }}>{A.makeMain}</button>
          </p>
        )}
        {outState === "done" && <div className="alert alert-success" role="status"><Icon name="success" size={18} />{A.done}</div>}
        {outState === "wrong" && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{A.wrongPw}</div>}
        {outState === "error" && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{A.error}</div>}
      </div>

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
