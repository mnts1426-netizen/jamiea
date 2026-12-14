"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { allowedEmailDomain, auth, firebaseConfigured } from "@/lib/firebase";
import { useAuth, useI18n, useTheme } from "@/components/Providers";
import { Icon } from "@/components/Icon";

export default function Login() {
  const { t, locale, setLocale } = useI18n();
  const { theme, toggle } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  const domainOk = (e: string) => !allowedEmailDomain || e.toLowerCase().endsWith(`@${allowedEmailDomain}`);

  const submit = async () => {
    setError("");
    if (mode === "up" && !domainOk(email)) return setError(t.emailDomainError);
    setBusy(true);
    try {
      if (mode === "up") {
        const cred = await createUserWithEmailAndPassword(auth(), email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth(), email.trim(), password);
      }
    } catch {
      setError(t.authError);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError("");
    try {
      const cred = await signInWithPopup(auth(), new GoogleAuthProvider());
      if (!domainOk(cred.user.email ?? "")) {
        await signOut(auth());
        setError(t.emailDomainError);
      }
    } catch {
      setError(t.authError);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-acc p-12 text-acc-ink lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">م</div>
          <div className="flex flex-col">
            <strong>{t.appName}</strong>
            <span className="text-sm opacity-80">{t.university}</span>
          </div>
        </div>
        <div className="flex max-w-lg flex-col gap-4">
          <h1 className="text-5xl font-bold leading-tight">{t.welcomeTitle}</h1>
          <p className="text-lg opacity-85">{t.welcomeSub}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 text-sm">
          {t.features.map((x) => (
            <div key={x} className="rounded-2xl bg-white/12 p-4 font-semibold">{x}</div>
          ))}
        </div>
      </section>

      <section className="flex flex-col p-6">
        <div className="flex justify-end gap-2">
          <button className="btn btn-ghost !px-3" onClick={() => setLocale(locale === "ar" ? "en" : "ar")}>
            <Icon name="globe" size={18} /> {t.language}
          </button>
          <button className="btn btn-ghost !px-3" onClick={toggle} aria-label={t.toggleTheme}>
            <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
          </button>
        </div>
        <div className="m-auto flex w-full max-w-sm flex-col gap-5">
          <h2 className="text-3xl font-bold">{mode === "in" ? t.signIn : t.signUp}</h2>
          {!firebaseConfigured && <p className="rounded-xl bg-warm-soft p-3 text-sm text-warm">{t.notConfigured}</p>}
          <button className="btn btn-ghost w-full" onClick={google} disabled={!firebaseConfigured}>
            {t.withGoogle}
          </button>
          <div className="flex items-center gap-3 text-xs text-mute">
            <span className="h-px flex-1 bg-line" />
            {t.or}
            <span className="h-px flex-1 bg-line" />
          </div>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            {mode === "up" && (
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t.fullName}
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </label>
            )}
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t.email}
              <input className="input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t.password}
              <input
                className="input"
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                minLength={6}
                required
              />
            </label>
            {error && <p className="text-sm text-bad">{error}</p>}
            <button className="btn btn-primary mt-2 w-full" disabled={busy || !firebaseConfigured}>
              {mode === "in" ? t.signIn : t.signUp}
            </button>
          </form>
          <button className="text-sm font-semibold text-acc" onClick={() => setMode(mode === "in" ? "up" : "in")}>
            {mode === "in" ? t.noAccount : t.haveAccount}
          </button>
        </div>
      </section>
    </div>
  );
}
