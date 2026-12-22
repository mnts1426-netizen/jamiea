"use client";

import { useAppearance } from "@/components/Appearance";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { signOut } from "firebase/auth";
import { auth, firebaseConfigured } from "@/lib/firebase";
import { useAuth, useI18n, useTheme } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Reminders } from "@/components/Reminders";
import { PrefsSync } from "@/lib/prefs";
import { useX } from "@/lib/dictionary-extra";
import { NAV_GROUPS, OWNER_GROUP, PHONE_BAR, SETTINGS_GROUP, visible, type NavItem } from "@/lib/nav";
import { AssistantPanel } from "@/components/AssistantPanel";
import { InstallHint } from "@/components/DeviceHints";
import { LegalGate } from "@/components/TrustGate";
import { useM } from "@/lib/dictionary-mobile";
import { trapFocus } from "@/components/Modal";
import { Notices } from "@/components/Notices";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const look = useAppearance();
  const { t, locale, setLocale } = useI18n();
  const { theme, toggle } = useTheme();
  const router = useRouter();
  const path = usePathname();
  const x = useX();
  const [collapsed, setCollapsed] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [more, setMore] = useState(false);
  const mm = useM().menu;
  // Menu sections the student folded away, so the long list of tools stays short.
  const [folded, setFolded] = useState<string[]>([]);

  // Restore the collapsed menu after hydration, and make the site installable and usable offline.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(localStorage.getItem("navCollapsed") === "1");
    try {
      setFolded(JSON.parse(localStorage.getItem("navFolded") ?? "null") ?? ["plan", "progress"]);
    } catch {}
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    if (loading) return;
    // A visitor who has never signed in on this device sees the intro page first; a returning student goes to sign in.
    if (user) localStorage.setItem("signedInBefore", "1");
    else {
      // An invitation to a live challenge goes to sign up and comes back to the challenge after.
      const here = window.location.pathname;
      const invited = here.startsWith("/play/");
      if (invited) sessionStorage.setItem("afterLogin", here);
      router.replace(invited || localStorage.getItem("signedInBefore") ? "/login" : "/");
    }
  }, [loading, user, router]);

  // The owner sees every admin page; a moderator sees the students page only.
  const staffGroup = profile?.role === "admin" ? [OWNER_GROUP] : profile?.role === "moderator" ? [{ ...OWNER_GROUP, items: OWNER_GROUP.items.filter((i) => i.key === "admin") }] : [];
  const groups = visible([...NAV_GROUPS, SETTINGS_GROUP, ...staffGroup]);
  const isActive = (i: NavItem) => [i.href, ...(i.also ?? [])].some((h) => path === h || path.startsWith(`${h}/`));
  const label = (i: NavItem) => x.nav[i.key as keyof typeof x.nav] ?? i.key;
  const fold = (key: string) => {
    const next = folded.includes(key) ? folded.filter((k) => k !== key) : [...folded, key];
    setFolded(next);
    localStorage.setItem("navFolded", JSON.stringify(next));
  };
  const phoneItems = PHONE_BAR.map((k) => groups.flatMap((g) => g.items).find((i) => i.key === k)).filter(Boolean) as NavItem[];

  if (!firebaseConfigured) return <Centered title={t.notConfigured} />;
  if (loading || !user || !profile) return <Centered title="" spinner />;
  if (profile.status !== "approved" && profile.role !== "admin")
    return (
      <Centered title={t.pendingTitle} sub={t.pendingSub}>
        <button className="btn btn-ghost" onClick={() => signOut(auth())}>
          {t.signOut}
        </button>
      </Centered>
    );

  return (
    <div className="flex min-h-dvh overflow-x-clip">
      {/* For keyboard users: the first Tab stop jumps past the menu straight to the page. */}
      <a
        href="#main"
        className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60]"
      >
        {locale === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}
      </a>
      <aside
        aria-label={locale === "ar" ? "القائمة" : "Menu"}
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col gap-5 border-e border-line bg-card px-3 py-6 md:flex ${
          collapsed ? "w-[76px] items-center" : "w-[264px]"
        }`}
      >
        <div className="flex items-center gap-3 px-2">
          {/* The student's own logo and university from "مظهري", else the platform's mark */}
          {look.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={look.logo} alt="" className="size-10 shrink-0 rounded-xl object-contain" />
          ) : (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-acc text-lg font-bold text-acc-ink">م</div>
          )}
          {!collapsed && (
            <div className="flex min-w-0 flex-col">
              <strong className="truncate text-base">{look.university || t.appName}</strong>
              <span className="truncate text-xs text-mute">{look.college || t.tagline}</span>
            </div>
          )}
        </div>
        <nav className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1" aria-label={x.menu}>
          {groups.map((g) => {
            // A folded section still shows the page the student is on.
            const isFolded = !collapsed && g.key !== "main" && folded.includes(g.key);
            const items = isFolded ? g.items.filter(isActive) : g.items;
            return (
            <div key={g.key} className="flex flex-col gap-0.5">
              {g.key !== "main" &&
                (collapsed ? (
                  <hr className="mx-3 mb-1 border-line" />
                ) : (
                  <button
                    className="flex items-center gap-1 rounded-md px-3 pb-0.5 text-start text-[11px] font-semibold tracking-wide text-mute hover:text-ink"
                    onClick={() => fold(g.key)}
                    aria-expanded={!isFolded}
                    aria-label={mm.toggle.replace("{name}", x.sections[g.key])}
                  >
                    <span className="flex-1">{x.sections[g.key]}</span>
                    <Icon name="chevronDown" size={14} className={`transition-transform ${isFolded ? "ltr:-rotate-90 rtl:rotate-90" : ""}`} />
                  </button>
                ))}
              {items.map((i) => {
                const active = isActive(i);
                return (
                  <Link
                    key={i.key}
                    href={i.href}
                    aria-label={label(i)}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? label(i) : undefined}
                    className={`relative flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm transition-colors ${
                      active ? "bg-acc-soft font-semibold text-acc" : "text-ink hover:bg-acc-soft"
                    }`}
                  >
                    {active && <span className="absolute inset-y-2 start-0 w-1 rounded-full bg-acc" aria-hidden="true" />}
                    <Icon name={i.icon} />
                    {!collapsed && <span className="flex-1">{label(i)}</span>}
                  </Link>
                );
              })}
            </div>
            );
          })}
        </nav>
        <div className="flex flex-col gap-1 border-t border-line pt-3">
          <button
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mute hover:bg-acc-soft"
            onClick={() => {
              setCollapsed(!collapsed);
              localStorage.setItem("navCollapsed", collapsed ? "0" : "1");
            }}
            aria-label={collapsed ? t.expand : t.collapse}
          >
            <Icon name="panel" />
            {!collapsed && t.collapse}
          </button>
          <button
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mute hover:bg-acc-soft"
            onClick={() => signOut(auth())}
            aria-label={t.signOut}
          >
            <Icon name="logout" />
            {!collapsed && t.signOut}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 px-4 pt-[calc(16px+env(safe-area-inset-top))] md:gap-3 md:px-8 md:pt-5">
          {/* Phones have no side menu: show the student's own logo and university here. */}
          <Link href="/dashboard" className="flex min-w-0 flex-1 items-center gap-2 md:hidden">
            {look.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={look.logo} alt="" className="size-9 shrink-0 rounded-xl object-contain" />
            ) : (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-acc font-bold text-acc-ink">م</span>
            )}
            <strong className="truncate text-sm">{look.university || t.appName}</strong>
          </Link>
          <Link href="/search" className="btn btn-ghost !px-3 md:hidden" aria-label={t.searchPlaceholder}>
            <Icon name="search" size={18} />
          </Link>
          <label className="hidden h-12 min-w-0 max-w-md flex-1 items-center gap-2 rounded-2xl border border-line bg-card px-4 md:flex">
            <Icon name="search" size={18} className="text-mute" />
            <input
              aria-label={t.searchPlaceholder}
              placeholder={t.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              onKeyDown={(e) => {
                const q = e.currentTarget.value.trim();
                if (e.key === "Enter" && q) router.push(`/search?q=${encodeURIComponent(q)}`);
              }}
            />
          </label>
          <div className="flex shrink-0 items-center gap-2 md:ms-auto">
            <button className="btn btn-ghost !px-3" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} aria-label={t.language}>
              <Icon name="globe" size={18} />
              <span className="hidden sm:inline">{t.language}</span>
            </button>
            <button className="btn btn-ghost !px-3" onClick={toggle} aria-label={t.toggleTheme}>
              <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
            </button>
            <button className="btn btn-primary" onClick={() => setAssistantOpen(true)} aria-label={t.assistant}>
              <Icon name="sparkle" size={18} />
              <span className="hidden sm:inline">{t.assistant}</span>
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="phone-main flex-1 px-4 pt-6 outline-none md:px-8">
          <OfflineNote />
          <Notices />
          {/* Each page slides in softly; keyed by the address so it plays on every move. */}
          <div key={path} className="page-in">{children}</div>
        </main>
      </div>

      <AssistantPanel open={assistantOpen} onClose={() => setAssistantOpen(false)} />

      <Reminders />
      <InstallHint />
      <PrefsSync />
      <LegalGate />

      {/* Phone navigation: four main pages, and "More" for the full grouped menu. */}
      <nav className="phone-bar fixed inset-x-3 z-30 flex h-16 items-center justify-around rounded-2xl border border-line bg-card shadow-lg md:hidden" aria-label={x.menu}>
        {phoneItems.map((i) => (
          <Link
            key={i.key}
            href={i.href}
            className={`flex min-w-14 flex-col items-center gap-0.5 text-[11px] ${isActive(i) ? "font-bold text-acc" : "text-mute"}`}
          >
            <Icon name={i.icon} size={22} />
            {label(i)}
          </Link>
        ))}
        <button className={`flex min-w-14 flex-col items-center gap-0.5 text-[11px] ${more ? "font-bold text-acc" : "text-mute"}`} onClick={() => setMore(true)}>
          <Icon name="grid" size={22} />
          {x.more}
        </button>
      </nav>
      {more && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 md:hidden" onClick={() => setMore(false)}>
          <div className="sheet-pad max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl bg-card p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={x.menu} ref={trapFocus} tabIndex={-1}>
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
            {groups.map((g) => (
              <section key={g.key} className="mb-4">
                {g.key !== "main" && <h2 className="mb-2 px-1 text-xs font-semibold text-mute">{x.sections[g.key]}</h2>}
                <div className="grid grid-cols-3 gap-2">
                  {g.items.map((i) => (
                    <Link
                      key={i.key}
                      href={i.href}
                      onClick={() => setMore(false)}
                      className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center text-xs ${
                        isActive(i) ? "border-acc bg-acc-soft font-bold text-acc" : "border-line"
                      }`}
                    >
                      <Icon name={i.icon} size={22} />
                      {label(i)}
                    </Link>
                  ))}
                </div>
              </section>
            ))}
            <button className="btn btn-ghost w-full" onClick={() => signOut(auth())}>
              <Icon name="logout" size={18} /> {t.signOut}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Centered({ title, sub, spinner, children }: { title: string; sub?: string; spinner?: boolean; children?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      {spinner && <div className="size-10 animate-spin rounded-full border-4 border-acc-soft border-t-acc" />}
      {title && <h1 className="text-2xl font-bold">{title}</h1>}
      {sub && <p className="max-w-md text-mute">{sub}</p>}
      {children}
    </div>
  );
}

/** A note at the top of the page while the device has no connection. */
function OfflineNote() {
  const m = useM();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  if (!offline) return null;
  return (
    <p className="mb-4 flex items-start gap-2 rounded-xl bg-warm-soft p-3 text-sm text-warm" role="status">
      <Icon name="cloudOff" size={18} className="mt-0.5 shrink-0" />
      {m.offline}
    </p>
  );
}
