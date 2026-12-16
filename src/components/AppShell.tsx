"use client";

import { useAppearance } from "@/components/Appearance";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { signOut } from "firebase/auth";
import { auth, firebaseConfigured } from "@/lib/firebase";
import { useAuth, useI18n, useTheme } from "@/components/Providers";
import { Icon, type IconName } from "@/components/Icon";
import { AssistantPanel } from "@/components/AssistantPanel";

type NavKey = "home" | "subjects" | "schedule" | "tasks" | "admin";
const NAV: Record<NavKey, { href: string; icon: IconName }> = {
  home: { href: "/dashboard", icon: "home" },
  subjects: { href: "/subjects", icon: "book" },
  schedule: { href: "/schedule", icon: "calendar" },
  tasks: { href: "/tasks", icon: "check" },
  admin: { href: "/admin", icon: "shield" },
};
const DEFAULT_ORDER: NavKey[] = ["home", "subjects", "schedule", "tasks"];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const look = useAppearance();
  const { t, locale, setLocale } = useI18n();
  const { theme, toggle } = useTheme();
  const router = useRouter();
  const path = usePathname();
  const [order, setOrder] = useState<NavKey[]>(DEFAULT_ORDER);
  const [collapsed, setCollapsed] = useState(false);
  const [dragging, setDragging] = useState<NavKey | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Restore the student's menu order and collapsed state after hydration.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const saved = JSON.parse(localStorage.getItem("navOrder") ?? "null") as NavKey[] | null;
      if (saved && DEFAULT_ORDER.every((k) => saved.includes(k))) setOrder(saved.filter((k) => k in NAV && k !== "admin"));
    } catch {}
    setCollapsed(localStorage.getItem("navCollapsed") === "1");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const items = useMemo(() => (profile?.role === "admin" ? [...order, "admin" as NavKey] : order), [order, profile]);
  const label: Record<NavKey, string> = {
    home: t.navHome,
    subjects: t.navSubjects,
    schedule: t.navSchedule,
    tasks: t.navTasks,
    admin: t.navAdmin,
  };

  const drop = (target: NavKey) => {
    if (!dragging || dragging === target || target === "admin") return;
    const next = order.filter((k) => k !== dragging);
    next.splice(next.indexOf(target), 0, dragging);
    setOrder(next);
    localStorage.setItem("navOrder", JSON.stringify(next));
  };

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
    <div className="flex min-h-screen overflow-x-clip">
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col gap-6 border-e border-line bg-card px-3 py-6 md:flex ${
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
        <nav className="flex flex-col gap-1">
          {items.map((k) => {
            const active = path.startsWith(NAV[k].href);
            return (
              <Link
                key={k}
                href={NAV[k].href}
                draggable={k !== "admin"}
                onDragStart={() => setDragging(k)}
                onDragEnd={() => setDragging(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => drop(k)}
                aria-label={label[k]}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active ? "bg-acc-soft font-semibold text-acc" : "text-ink hover:bg-acc-soft"
                } ${dragging === k ? "opacity-40" : ""}`}
              >
                <Icon name={NAV[k].icon} />
                {!collapsed && <span className="flex-1">{label[k]}</span>}
                {!collapsed && k !== "admin" && <Icon name="grip" size={14} className="opacity-0 group-hover:opacity-40" />}
              </Link>
            );
          })}
        </nav>
        {!collapsed && <p className="px-3 text-xs text-mute">{t.dragHint}</p>}
        <div className="mt-auto flex flex-col gap-1">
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
        <header className="flex items-center gap-3 px-4 pt-5 md:px-8">
          <label className="flex h-12 min-w-0 max-w-md flex-1 items-center gap-2 rounded-2xl border border-line bg-card px-4">
            <Icon name="search" size={18} className="text-mute" />
            <input
              aria-label={t.searchPlaceholder}
              placeholder={t.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              onKeyDown={(e) => {
                const q = e.currentTarget.value.trim();
                if (e.key === "Enter" && q) router.push(`/subjects?q=${encodeURIComponent(q)}`);
              }}
            />
          </label>
          <div className="ms-auto flex shrink-0 items-center gap-2">
            <button className="btn btn-ghost !px-3" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} aria-label={t.language}>
              <Icon name="globe" size={18} />
              <span className="hidden sm:inline">{t.language}</span>
            </button>
            <button className="btn btn-ghost !px-3" onClick={toggle} aria-label={t.toggleTheme}>
              <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
            </button>
            <button className="btn btn-primary" onClick={() => setAssistantOpen(true)}>
              <Icon name="sparkle" size={18} />
              <span className="hidden sm:inline">{t.assistant}</span>
            </button>
          </div>
        </header>
        <main className="flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-10">{children}</main>
      </div>

      <AssistantPanel open={assistantOpen} onClose={() => setAssistantOpen(false)} />

      {/* Phone navigation */}
      <nav className="fixed inset-x-3 bottom-4 z-30 flex h-16 items-center justify-around rounded-2xl border border-line bg-card shadow-lg md:hidden">
        {order.slice(0, 4).map((k) => (
          <Link
            key={k}
            href={NAV[k].href}
            className={`flex min-w-14 flex-col items-center gap-0.5 text-[11px] ${path.startsWith(NAV[k].href) ? "font-bold text-acc" : "text-mute"}`}
          >
            <Icon name={NAV[k].icon} size={22} />
            {label[k]}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Centered({ title, sub, spinner, children }: { title: string; sub?: string; spinner?: boolean; children?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      {spinner && <div className="size-10 animate-spin rounded-full border-4 border-acc-soft border-t-acc" />}
      {title && <h1 className="text-2xl font-bold">{title}</h1>}
      {sub && <p className="max-w-md text-mute">{sub}</p>}
      {children}
    </div>
  );
}
