"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { doc, onSnapshot, setDoc, updateDoc } from "firebase/firestore";
import { usePlay } from "@/lib/dictionary-play";
import { signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { emailToUsername } from "@/lib/access";
import { hashRecoveryCode, newRecoveryCode } from "@/lib/recovery";
import { SecurityCard } from "@/components/SecurityCard";
import { useTr } from "@/lib/dictionary-trust";
import { trapFocus } from "@/components/Modal";

export default function AccountPage() {
  const { t, fmt, locale } = useI18n();
  const A = t.acct;
  const { user, profile } = useAuth();
  const router = useRouter();
  const username = profile?.username || emailToUsername(user?.email);

  const [name, setName] = useState(profile?.name ?? "");
  const [nameState, setNameState] = useState<"" | "saving" | "saved">("");
  const [hasCode, setHasCode] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const TR = useTr().account;
  const [busy, setBusy] = useState<"" | "export-xlsx" | "export-json" | "delete" | "code">("");
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (profile?.name) setName(profile.name);
  }, [profile?.name]);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db(), "users", user.uid, "prefs", "recovery"), (s) => setHasCode(Boolean(s.data()?.hash)), () => setHasCode(false));
  }, [user]);

  // The mobile number stays in the student's own private settings (prefs/contact); only the owner's admin page reads it.
  const PH = usePlay().phone;
  const [phone, setPhone] = useState("");
  const [savedPhone, setSavedPhone] = useState("");
  const [phoneState, setPhoneState] = useState<"" | "saving" | "saved" | "bad">("");
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db(), "users", user.uid, "prefs", "contact"), (s) => {
      const p = String(s.data()?.phone ?? "");
      setSavedPhone(p);
      setPhone((cur) => cur || p);
    }, () => undefined);
  }, [user]);
  const savePhone = async () => {
    if (!user) return;
    const digits = phone.replace(/[\s-]/g, "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    if (digits && !/^\+?\d{8,15}$/.test(digits)) return setPhoneState("bad");
    setPhoneState("saving");
    try {
      await setDoc(doc(db(), "users", user.uid, "prefs", "contact"), { phone: digits });
      setPhone(digits);
      setPhoneState("saved");
    } catch {
      setPhoneState("");
      setError(A.error);
    }
  };

  const token = async () => (await auth().currentUser?.getIdToken()) ?? "";

  const saveName = async () => {
    if (!user || !name.trim()) return;
    setNameState("saving");
    try {
      await updateDoc(doc(db(), "users", user.uid), { name: name.trim().slice(0, 60) });
      setNameState("saved");
    } catch {
      setNameState("");
      setError(A.error);
    }
  };

  const makeCode = async () => {
    if (!user) return;
    setBusy("code");
    setError("");
    try {
      const c = newRecoveryCode();
      const saving = setDoc(doc(db(), "users", user.uid, "prefs", "recovery"), { hash: await hashRecoveryCode(c), tries: 0, createdAt: Date.now() });
      // Show the code at once; the save finishes in the background (and is undone on screen if it fails).
      setCode(c);
      setCopied(false);
      setBusy("");
      await saving.catch(() => {
        setCode("");
        setError(A.error);
      });
    } catch {
      setError(A.error);
    } finally {
      setBusy("");
    }
  };

  const downloadText = (text: string, filename: string, type = "text/plain") => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Excel to read and keep; JSON for a complete copy (every field, as stored).
  const exportData = async (kind: "xlsx" | "json") => {
    setBusy(`export-${kind}`);
    setError("");
    try {
      const res = await fetch("/api/account/export", { method: "POST", headers: { Authorization: `Bearer ${await token()}` } });
      if (!res.ok) throw new Error();
      const text = await res.text();
      if (kind === "json") downloadText(text, "my-data.json", "application/json");
      else {
        const { dataSheets } = await import("@/lib/exportSheets");
        const { makeXlsx } = await import("@/lib/xlsx");
        const blob = await makeXlsx(dataSheets(JSON.parse(text), locale), locale === "ar");
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "my-data.xlsx";
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch {
      setError(A.error);
    } finally {
      setBusy("");
    }
  };

  const confirmWord = username || A.deleteConfirmWord;
  const deleteAccount = async () => {
    setBusy("delete");
    setError("");
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
        body: JSON.stringify({ confirm: true }),
      });
      if (!res.ok) throw new Error();
      localStorage.removeItem("appearance");
      await signOut(auth()).catch(() => {});
      router.replace("/");
    } catch {
      setError(A.error);
      setBusy("");
    }
  };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="t-h1">{A.title}</h1>
        <p className="t-md t-muted mt-1">{A.sub}</p>
      </div>
      {error && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{error}</div>}

      <section className="card flex flex-col gap-4 p-5">
        <h2 className="t-h3">{A.profile}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">
            <span>{A.name}</span>
            <div className="flex gap-2">
              <input className="input min-w-0 flex-1" value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setNameState(""); }} />
              <button className="btn btn-soft" onClick={saveName} disabled={!name.trim() || name.trim() === profile?.name || nameState === "saving"}>
                {nameState === "saved" ? A.saved : A.save}
              </button>
            </div>
          </label>
          <label className="field">
            <span>{PH.label}</span>
            <div className="flex gap-2">
              <input className="input min-w-0 flex-1" dir="ltr" type="tel" inputMode="tel" autoComplete="tel" value={phone} maxLength={20} onChange={(e) => { setPhone(e.target.value); setPhoneState(""); }} />
              <button className="btn btn-soft" onClick={savePhone} disabled={phone === savedPhone || phoneState === "saving"}>
                {phoneState === "saved" ? A.saved : A.save}
              </button>
            </div>
            <span className={phoneState === "bad" ? "field-error" : "field-hint"}>{phoneState === "bad" ? PH.invalid : PH.hint}</span>
          </label>
          {username && (
            <div className="field">
              <span>{A.username}</span>
              <div className="input flex items-center t-muted" dir="ltr">{username}</div>
            </div>
          )}
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><Icon name="lock" size={20} /></span>
          <div>
            <h2 className="t-h3">{A.recovery}</h2>
            <p className="t-sm t-muted mt-1">{username ? A.recoverySub : A.googleNote}</p>
          </div>
        </div>
        {username && (
          <>
            {code ? (
              <div className="flex flex-col gap-3 rounded-md border-2 border-dashed border-primary bg-primary-soft p-4">
                <span className="t-sm font-semibold">{A.codeTitle}</span>
                <code className="t-h2 select-all text-center tracking-wider" dir="ltr">{code}</code>
                <p className="t-sm text-warning flex items-start gap-2"><Icon name="alert" size={18} className="mt-0.5 shrink-0" />{A.codeWarn}</p>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-primary btn-sm" onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}>{copied ? A.copied : A.copy}</button>
                  <button className="btn btn-soft btn-sm" onClick={() => downloadText(`${t.appName}\n${A.username}: ${username}\n${A.codeTitle}: ${code}\n`, "recovery-code.txt")}>{A.downloadCode}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setCode("")}>{A.codeSaved}</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                {hasCode === null ? <div className="skeleton h-5 w-40" /> : (
                  <span className={`t-sm flex items-center gap-2 ${hasCode ? "text-success" : "text-warning"}`}>
                    <Icon name={hasCode ? "success" : "alert"} size={18} />{hasCode ? A.recoveryHas : A.recoveryNone}
                  </span>
                )}
                <button className={`btn ${hasCode ? "btn-soft" : "btn-primary"}`} onClick={makeCode} disabled={busy === "code"}>
                  {busy === "code" && <span className="spinner" aria-hidden />}{hasCode ? A.remakeCode : A.makeCode}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <SecurityCard />

      <section className="card flex flex-col gap-4 p-5">
        <h2 className="t-h3">{A.privacy}</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="t-md font-medium">{A.exportTitle}</p>
            <p className="t-sm t-muted">{A.exportSub} {TR.exportNote}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-soft" onClick={() => void exportData("xlsx")} disabled={busy.startsWith("export")}>
              {busy === "export-xlsx" ? <span className="spinner" aria-hidden /> : <Icon name="grid" size={18} />}{TR.exportExcel}
            </button>
            <button className="btn btn-ghost" onClick={() => void exportData("json")} disabled={busy.startsWith("export")} title={TR.exportJsonHint}>
              {busy === "export-json" ? <span className="spinner" aria-hidden /> : <Icon name="download" size={18} />}{TR.exportJson}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="min-w-0">
            <p className="t-md font-medium text-error">{A.deleteTitle}</p>
            <p className="t-sm t-muted">{A.deleteSub}</p>
          </div>
          <button className="btn btn-danger" onClick={() => { setConfirmText(""); setConfirmOpen(true); }} disabled={profile?.role === "admin"}>
            <Icon name="trash" size={18} />{A.deleteBtn}
          </button>
        </div>
        <Link href="/privacy" className="link t-sm self-start">{A.legal}</Link>
      </section>

      {confirmOpen && (
        <div className="overlay" onClick={() => busy !== "delete" && setConfirmOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="del-title" ref={trapFocus} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col gap-3 p-5">
              <h3 id="del-title" className="t-h3">{A.deleteConfirmTitle}</h3>
              <p className="t-md t-muted">{username ? fmt(A.deleteConfirmSub, { u: username }) : A.deleteConfirmSubNoUser}</p>
              <input className="input" dir="auto" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label={A.deleteConfirmTitle} autoFocus />
            </div>
            <div className="flex justify-end gap-2 border-t border-border p-5">
              <button className="btn btn-ghost" onClick={() => setConfirmOpen(false)} disabled={busy === "delete"}>{A.cancel}</button>
              <button className="btn btn-danger" onClick={deleteAccount} disabled={confirmText.trim().toLowerCase() !== confirmWord.toLowerCase() || busy === "delete"}>
                {busy === "delete" && <span className="spinner" aria-hidden />}{busy === "delete" ? A.deleting : A.deleteBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
