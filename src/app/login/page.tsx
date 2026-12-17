"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { allowedEmailDomain, auth, firebaseConfigured } from "@/lib/firebase";
import { loginToEmail, normalizeUsername, OPEN_TESTING, USERNAME_DOMAIN, USERNAME_PATTERN } from "@/lib/access";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTr } from "@/lib/dictionary-trust";
import { LEGAL_VERSION, SIGNUP_ACCEPT_KEY } from "@/lib/legal";
import { forgetAccount, rememberAccount, savedAccounts, type SavedAccount } from "@/lib/savedAccounts";
import { usePlay } from "@/lib/dictionary-play";

export default function Login() {
  const { t, locale, setLocale } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up" | "recover">("up");
  const [notice, setNotice] = useState("");
  // The landing page's "sign in" link opens this page on the sign-in form.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).get("mode") === "signin") setMode("in");
  }, []);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const AC = usePlay().accounts;
  useEffect(() => {
    const list = savedAccounts();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAccounts(list);
    // A device that has signed in before opens on the sign-in form.
    if (list.length) setMode((m) => (m === "up" ? "in" : m));
  }, []);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const tr = useTr();

  useEffect(() => {
    if (!user) return;
    const back = sessionStorage.getItem("afterLogin") ?? "";
    sessionStorage.removeItem("afterLogin");
    router.replace(/^\/play\/\d{6}$/.test(back) ? back : "/dashboard");
  }, [user, router]);

  const errorText = (e: unknown) => {
    const code = e instanceof FirebaseError ? e.code : "";
    if (code === "auth/email-already-in-use") return t.usernameTaken;
    if (code === "auth/weak-password") return t.weakPassword;
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found" || code === "auth/invalid-email")
      return t.wrongLogin;
    return t.authError;
  };

  const submit = async () => {
    setError("");
    if (mode === "up") {
      if (!name.trim()) return setError(t.nameRequired);
      if (!USERNAME_PATTERN.test(normalizeUsername(username))) return setError(t.usernameInvalid);
      if (password.length < 6) return setError(t.weakPassword);
      if (!agreed) return setError(tr.signup.required);
    }
    setBusy(true);
    try {
      if (mode === "up") {
        // The profile is created as soon as the account exists; it reads the name from here.
        sessionStorage.setItem("signupName", name.trim());
        sessionStorage.setItem(SIGNUP_ACCEPT_KEY, LEGAL_VERSION);
        const cred = await createUserWithEmailAndPassword(auth(), `${normalizeUsername(username)}@${USERNAME_DOMAIN}`, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        rememberAccount({ username: normalizeUsername(username), name: name.trim() });
      } else {
        const cred = await signInWithEmailAndPassword(auth(), loginToEmail(username), password);
        rememberAccount({ username: username.trim(), name: cred.user.displayName ?? "" });
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError("");
    try {
      const cred = await signInWithPopup(auth(), new GoogleAuthProvider());
      const domainOk = OPEN_TESTING || !allowedEmailDomain || (cred.user.email ?? "").toLowerCase().endsWith(`@${allowedEmailDomain}`);
      if (!domainOk) {
        await signOut(auth());
        setError(t.emailDomainError);
      }
    } catch {
      setError(t.authError);
    }
  };

  const switchMode = () => {
    setMode(mode === "in" ? "up" : "in");
    setNotice("");
    setError("");
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-on-primary lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-white/15">
            <Icon name="book" />
          </div>
          <div className="flex flex-col">
            <strong>{t.appName}</strong>
            <span className="t-sm opacity-85">{t.tagline}</span>
          </div>
        </div>
        <div className="flex max-w-lg flex-col gap-4">
          <h1 className="t-display">{t.welcomeTitle}</h1>
          <p className="t-lg opacity-90">{t.welcomeSub}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 t-sm">
          {t.features.map((x) => (
            <div key={x} className="rounded-[var(--radius-lg)] bg-white/12 p-4 font-semibold">{x}</div>
          ))}
        </div>
      </section>

      <section className="flex flex-col p-4 sm:p-6">
        <div className="flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => setLocale(locale === "ar" ? "en" : "ar")}>
            <Icon name="globe" size={18} /> {t.language}
          </button>
          <ThemeToggle />
        </div>
        <div className="m-auto flex w-full max-w-sm flex-col gap-6 py-8">
          <div>
            <h1 className="t-h1">{mode === "recover" ? t.recov.title : mode === "in" ? t.signIn : t.signUp}</h1>
            <p className="t-md t-muted mt-1">{mode === "recover" ? t.recov.sub : mode === "in" ? t.signInSub : t.signUpSub}</p>
          </div>
          {notice && mode === "in" && <div className="alert alert-success" role="status"><Icon name="success" />{notice}</div>}
          {mode === "recover" ? (
            <RecoverForm
              initialUser={username}
              onDone={() => { setNotice(t.recov.ok); setPassword(""); setMode("in"); }}
              onBack={() => setMode("in")}
            />
          ) : (<>
          {!firebaseConfigured && (
            <div className="alert alert-warning"><Icon name="alert" />{t.notConfigured}</div>
          )}
          {mode === "in" && accounts.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="field-label">{AC.title}</span>
              <ul className="flex flex-col gap-2">
                {accounts.map((a) => (
                  <li key={a.username} className="flex items-center gap-2">
                    <button
                      type="button"
                      className={`opt flex-1 ${username === a.username ? "opt-picked" : ""}`}
                      onClick={() => {
                        setUsername(a.username);
                        document.getElementById("login-password")?.focus();
                      }}
                    >
                      <span className="opt-key" aria-hidden>{(a.name || a.username).slice(0, 1)}</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <strong className="t-sm truncate">{a.name || a.username}</strong>
                        <span className="t-xs t-muted" dir="ltr">{a.username}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      aria-label={AC.forget.replace("{name}", a.name || a.username)}
                      onClick={() => {
                        forgetAccount(a.username);
                        setAccounts(savedAccounts());
                      }}
                    >
                      <Icon name="x" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            {mode === "up" && (
              <label className="field">
                <span className="field-label">{t.fullName}</span>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </label>
            )}
            <label className="field">
              <span className="field-label">{t.username}</span>
              <input
                className="input"
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
              />
              <span className="field-hint">{mode === "up" ? t.usernameHint : t.loginHint}</span>
            </label>
            <label className="field">
              <span className="field-label">{t.password}</span>
              <input
                id="login-password"
                className="input"
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                required
              />
              {mode === "up" && <span className="field-hint">{t.passwordHint}</span>}
              {mode === "in" && (
                <button type="button" className="link t-sm self-start" onClick={() => { setError(""); setMode("recover"); }}>{t.recov.forgot}</button>
              )}
            </label>
            {mode === "up" && (
              <label className="check t-sm">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                <span>{tr.signup.label} <Link href="/terms" className="link" target="_blank">{t.land.terms}</Link> {t.recov.and} <Link href="/privacy" className="link" target="_blank">{t.land.privacy}</Link></span>
              </label>
            )}
            {error && (
              <div className="alert alert-error" role="alert"><Icon name="error" />{error}</div>
            )}
            <button className="btn btn-primary btn-lg mt-1 w-full" disabled={busy || !firebaseConfigured}>
              {busy && <span className="spinner" />}
              {mode === "in" ? t.signIn : t.signUp}
            </button>
          </form>
          <button className="btn btn-text w-full" onClick={switchMode}>
            {mode === "in" ? t.noAccount : t.haveAccount}
          </button>
          <div className="flex items-center gap-3 t-xs t-muted">
            <span className="h-px flex-1 bg-border" />
            {t.or}
            <span className="h-px flex-1 bg-border" />
          </div>
          <button className="btn btn-ghost w-full" onClick={google} disabled={!firebaseConfigured}>
            {t.withGoogle}
          </button>
          {mode === "up" && <p className="t-xs t-muted text-center">{tr.aiNote}</p>}
          </>)}
        </div>
      </section>
    </main>
  );
}

/** Sets a new password with the recovery code the student saved in "My account". */
function RecoverForm({ initialUser, onDone, onBack }: { initialUser: string; onDone: () => void; onBack: () => void }) {
  const { t } = useI18n();
  const tr = useTr();
  const R = t.recov;
  const [user, setUser] = useState(initialUser);
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [support, setSupport] = useState(false);

  const submit = async () => {
    setError("");
    if (pw.length < 6) return setError(t.weakPassword);
    setBusy(true);
    try {
      const res = await fetch("/api/account/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user, code, password: pw }),
      });
      if (res.ok) return onDone();
      setError(res.status === 429 ? R.tooMany : res.status === 400 ? R.wrong : t.authError);
    } catch {
      setError(t.authError);
    } finally {
      setBusy(false);
    }
  };

  if (support) return <SupportRecovery initialUser={user} onBack={() => setSupport(false)} />;
  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <label className="field">
        <span className="field-label">{t.username}</span>
        <input className="input" dir="ltr" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} />
      </label>
      <label className="field">
        <span className="field-label">{R.code}</span>
        <input className="input tracking-wider" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" autoCapitalize="characters" autoComplete="one-time-code" spellCheck={false} />
        <button type="button" className="link t-sm self-start" onClick={() => setSupport(true)}>{tr.support.link}</button>
      </label>
      <label className="field">
        <span className="field-label">{R.newPassword}</span>
        <input className="input" type="password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
        <span className="field-hint">{t.passwordHint}</span>
      </label>
      {error && <div className="alert alert-error" role="alert"><Icon name="error" />{error}</div>}
      <button className="btn btn-primary btn-lg w-full" disabled={busy || !user.trim() || !code.trim() || !pw}>
        {busy && <span className="spinner" />}{R.submit}
      </button>
      <button type="button" className="btn btn-text w-full" onClick={onBack}>{R.back}</button>
    </form>
  );
}

/** For a student with no recovery code: questions about the account, sent to the owner, who checks
 *  them against the account and sends a new recovery code to the contact given here. */
function SupportRecovery({ initialUser, onBack }: { initialUser: string; onBack: () => void }) {
  const S = useTr().support;
  const [f, setF] = useState({ username: initialUser, contact: "", subjects: "", created: "", last: "", more: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/account/recover-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      if (res.ok) setSent(true);
      else setError(res.status === 429 ? S.tooMany : S.error);
    } catch {
      setError(S.error);
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <div className="flex flex-col gap-4">
        <div className="alert alert-success" role="status"><Icon name="success" />{S.sent}</div>
        <button type="button" className="btn btn-text w-full" onClick={onBack}>{S.back}</button>
      </div>
    );
  const ready = f.username.trim().length >= 3 && f.contact.trim().length >= 5 && f.subjects.trim().length >= 3;
  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h3 className="t-h3">{S.title}</h3>
      <p className="t-sm t-muted">{S.intro}</p>
      <label className="field">
        <span className="field-label">{S.username}</span>
        <input className="input" dir="ltr" value={f.username} onChange={set("username")} maxLength={120} autoComplete="username" autoCapitalize="none" spellCheck={false} />
      </label>
      <label className="field">
        <span className="field-label">{S.contact}</span>
        <input className="input" dir="ltr" value={f.contact} onChange={set("contact")} maxLength={120} autoComplete="email" />
      </label>
      <label className="field">
        <span className="field-label">{S.subjects}</span>
        <input className="input" value={f.subjects} onChange={set("subjects")} maxLength={300} />
      </label>
      <label className="field">
        <span className="field-label">{S.created}</span>
        <input className="input" value={f.created} onChange={set("created")} maxLength={120} placeholder={S.createdHint} />
      </label>
      <label className="field">
        <span className="field-label">{S.last}</span>
        <input className="input" value={f.last} onChange={set("last")} maxLength={120} />
      </label>
      <label className="field">
        <span className="field-label">{S.more}</span>
        <textarea className="input" value={f.more} onChange={set("more")} maxLength={1000} rows={3} />
      </label>
      {error && <div className="alert alert-error" role="alert"><Icon name="error" />{error}</div>}
      <button className="btn btn-primary btn-lg w-full" disabled={busy || !ready}>
        {busy && <span className="spinner" />}{S.send}
      </button>
      <button type="button" className="btn btn-text w-full" onClick={onBack}>{S.back}</button>
    </form>
  );
}
