"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { ThemePicker, ThemeToggle } from "@/components/ThemeToggle";
import { useAuth, useTheme } from "@/components/Providers";
import NotFound from "@/app/not-found";
import { BRAND } from "@/lib/brand";

/* A review page, for the owner only, that shows every piece of the design system, in the current mode,
   plus a side-by-side comparison of both modes. It is not linked from the app. */

const COLORS: { token: string; name: string; light: string; dark: string }[] = [
  { token: "--bg", name: "الخلفية", light: "#F2F1EE", dark: "#141518" },
  { token: "--surface", name: "البطاقات", light: "#FFFFFF", dark: "#1D1F23" },
  { token: "--surface-2", name: "سطح ثانوي", light: "#F7F6F3", dark: "#25272C" },
  { token: "--border", name: "الحدود", light: "#E2E0DB", dark: "#2C2F35" },
  { token: "--text", name: "النص", light: "#121214", dark: "#ECEBE8" },
  { token: "--text-2", name: "نص ثانوي", light: "#5F5E66", dark: "#A3A2A9" },
  { token: "--primary", name: "الأساسي", light: "#2F5BFF", dark: "#6B8CFF" },
  { token: "--primary-soft", name: "أساسي خفيف", light: "#EEF2FF", dark: "#20263D" },
  { token: "--on-primary", name: "نص على الأساسي", light: "#FFFFFF", dark: "#141518" },
];

const STATUS: { key: "success" | "error" | "warning" | "info"; name: string; icon: IconName; light: string; dark: string }[] = [
  { key: "success", name: "نجاح", icon: "success", light: "#16794A", dark: "#4FC48A" },
  { key: "error", name: "خطأ", icon: "error", light: "#C2302A", dark: "#FF8A80" },
  { key: "warning", name: "تحذير", icon: "alert", light: "#8A5300", dark: "#F2B84B" },
  { key: "info", name: "معلومة", icon: "info", light: "#1C64C8", dark: "#6CB6FF" },
];

const SUBJECTS: { key: string; name: string }[] = [
  { key: "blue", name: "برمجة 1" },
  { key: "violet", name: "رياضيات منفصلة" },
  { key: "mint", name: "أحياء" },
  { key: "orange", name: "مبادئ الإحصاء" },
  { key: "coral", name: "كيمياء عامة" },
  { key: "pink", name: "لغة إنجليزية" },
  { key: "teal", name: "فيزياء" },
  { key: "yellow", name: "ثقافة إسلامية" },
];

const TYPE = [
  { cls: "t-display", name: "عنوان رئيسي كبير", size: "40 / 52" },
  { cls: "t-h1", name: "عنوان الصفحة", size: "32 / 44" },
  { cls: "t-h2", name: "عنوان قسم", size: "24 / 34" },
  { cls: "t-h3", name: "عنوان بطاقة", size: "20 / 30" },
  { cls: "t-lg", name: "نص كبير للمقدمات", size: "18 / 30" },
  { cls: "t-md", name: "النص الأساسي للقراءة", size: "16 / 26" },
  { cls: "t-sm", name: "نص الأزرار والجداول", size: "14 / 22" },
  { cls: "t-xs", name: "ملاحظات صغيرة وتواريخ", size: "12 / 18" },
];

const SPACES = [4, 8, 12, 16, 24, 32, 48, 64];
const RADII = [
  { v: "--radius-sm", name: "صغير", px: 8 },
  { v: "--radius-md", name: "متوسط", px: 12 },
  { v: "--radius-lg", name: "كبير", px: 20 },
  { v: "--radius-full", name: "دائري", px: 999 },
];

const ICONS: IconName[] = [
  "home", "book", "file", "upload", "calendar", "clock", "check", "sparkle", "search", "filter",
  "bell", "user", "settings", "mail", "lock", "eye", "edit", "trash", "plus", "x",
  "menu", "more", "chevronDown", "chevronLeft", "send", "globe", "sun", "moon", "flame", "star",
  "info", "alert", "success", "error", "help", "inbox", "cloudOff", "shield", "logout", "panel",
];

/** Only the owner sees this page; for everyone else it is a page that does not exist. */
export default function DesignSystemPage() {
  const { profile, loading } = useAuth();
  if (loading) return null;
  if (profile?.role !== "admin") return <NotFound />;
  return <DesignSystem />;
}

function DesignSystem() {
  const { theme } = useTheme();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="grid h-10 w-10 place-items-center rounded-[var(--radius-md)] bg-primary text-on-primary">
            <Icon name="book" size={20} />
          </div>
          <div className="flex-1">
            <div className="t-sm font-bold">{BRAND.name}</div>
            <div className="t-xs t-muted">نظام التصميم · الوضع {theme === "dark" ? "الداكن" : "الفاتح"}</div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6">
        <div>
          <h1 className="t-h1">نظام التصميم</h1>
          <p className="t-lg t-muted mt-2 max-w-2xl">
            كل الألوان والخطوط والمكوّنات اللي بتُبنى منها صفحات المنصة. اضغط زر الشمس/القمر فوق عشان تشوف كل شي بالوضع الثاني.
          </p>
        </div>

        <BothModes />

        <Section title="الألوان" note="كل لون متغيّر CSS واحد، والوضع يتغيّر من مكان واحد. كل النصوص تحقق تباين 4.5:1 أو أعلى.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {COLORS.map((c) => (
              <Swatch key={c.token} bg={`var(${c.token})`} name={c.name} token={c.token} hex={theme === "dark" ? c.dark : c.light} />
            ))}
            {STATUS.map((s) => (
              <Swatch key={s.key} bg={`var(--${s.key})`} name={s.name} token={`--${s.key}`} hex={theme === "dark" ? s.dark : s.light} />
            ))}
          </div>
        </Section>

        <Section title="ألوان المواد" note="كل مادة تاخذ لون من ثمانية، عشان يميّزها الطالب بسرعة في الجدول والملفات والمهام. مأخوذة من لمسات معجم الألوان، ومعدّلة عشان النص يقرأ بوضوح بالوضعين.">
          <div className="card flex flex-col gap-5 p-5">
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((s) => (
                <span key={s.key} className={`subj-chip subj-${s.key}`}>{s.name}</span>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SUBJECTS.slice(0, 4).map((s, i) => (
                <div key={s.key} className={`subj-${s.key} flex items-center gap-3 rounded-[var(--radius-md)] border border-border p-3`}>
                  <span className="h-10 w-1.5 rounded-full" style={{ background: "var(--c)" }} />
                  <div className="flex-1">
                    <div className="t-sm font-semibold">{s.name}</div>
                    <div className="t-xs t-muted">{["8:00 ص · قاعة 12", "10:00 ص · معمل 3", "1:00 م · قاعة 5", "3:00 م · أونلاين"][i]}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section title="الخط والأحجام" note="خط IBM Plex Sans Arabic بأربعة أوزان: 400 و500 و600 و700. الأحجام بالبكسل: الحجم / ارتفاع السطر.">
          <div className="card divide-y divide-border">
            {TYPE.map((t) => (
              <div key={t.cls} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
                <span className={t.cls}>{t.name}</span>
                <code className="t-xs t-muted" dir="ltr">{t.size}</code>
              </div>
            ))}
          </div>
        </Section>

        <Section title="المسافات والزوايا والظلال" note="كل المسافات من مضاعفات 4، وثلاث زوايا فقط، وثلاث ظلال.">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5">
              <h3 className="t-sm mb-4 font-semibold">المسافات</h3>
              <div className="flex flex-col gap-2">
                {SPACES.map((s) => (
                  <div key={s} className="flex items-center gap-3">
                    <code className="t-xs t-muted w-8" dir="ltr">{s}</code>
                    <div className="h-3 rounded-full bg-primary" style={{ width: s * 2 }} />
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <h3 className="t-sm mb-4 font-semibold">الزوايا</h3>
              <div className="grid grid-cols-2 gap-3">
                {RADII.map((r) => (
                  <div key={r.v} className="flex flex-col items-center gap-2">
                    <div className="h-16 w-16 border-2 border-primary bg-primary-soft" style={{ borderRadius: `var(${r.v})` }} />
                    <span className="t-xs t-muted">{r.name} · {r.px === 999 ? "كامل" : r.px}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <h3 className="t-sm mb-4 font-semibold">الظلال</h3>
              <div className="flex flex-col gap-4">
                {["sm", "md", "lg"].map((s) => (
                  <div key={s} className="rounded-[var(--radius-md)] bg-surface px-4 py-3 t-sm" style={{ boxShadow: `var(--shadow-${s})` }}>
                    ظل {s === "sm" ? "خفيف" : s === "md" ? "متوسط (عند المرور)" : "قوي (القوائم والنوافذ)"}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section title="الأيقونات" note="مجموعة واحدة بخط رفيع (1.8) وزوايا دائرية، بحجم 20 افتراضيًا.">
          <div className="card grid grid-cols-5 gap-1 p-3 sm:grid-cols-8 lg:grid-cols-10">
            {ICONS.map((n) => (
              <div key={n} className="flex flex-col items-center gap-1 rounded-[var(--radius-sm)] py-3 hover:bg-surface-2" title={n}>
                <Icon name={n} size={22} />
                <span className="t-xs t-muted" dir="ltr">{n}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="الأزرار" note="أساسي للإجراء الأهم في الشاشة (زر واحد غالبًا)، وثانوي وشفاف للباقي، وأحمر للحذف.">
          <div className="card flex flex-col gap-5 p-5">
            <Row label="الأنواع">
              <button className="btn btn-primary"><Icon name="upload" size={18} />رفع ملف</button>
              <button className="btn btn-soft">ثانوي خفيف</button>
              <button className="btn btn-ghost">ثانوي بحد</button>
              <button className="btn btn-text">رابط نصي</button>
              <button className="btn btn-danger"><Icon name="trash" size={18} />حذف</button>
            </Row>
            <Row label="الأحجام">
              <button className="btn btn-primary btn-sm">صغير</button>
              <button className="btn btn-primary">عادي</button>
              <button className="btn btn-primary btn-lg">كبير</button>
              <button className="btn btn-ghost btn-icon" aria-label="إعدادات"><Icon name="settings" size={18} /></button>
            </Row>
            <Row label="الحالات">
              <button className="btn btn-primary" disabled>غير متاح</button>
              <button className="btn btn-primary" aria-busy="true"><span className="spinner" />جاري التلخيص…</button>
            </Row>
          </div>
        </Section>

        <Section title="الحقول" note="العنوان فوق الحقل دائمًا، والخطأ يظهر تحته بالأحمر مع شرح بسيط.">
          <FieldsDemo />
        </Section>

        <Section title="الشارات والتنبيهات">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <span className="badge badge-neutral">مسودة</span>
              <span className="badge badge-primary">رياضيات 101</span>
              <span className="badge badge-success"><Icon name="done" size={12} />مكتمل</span>
              <span className="badge badge-error">متأخر</span>
              <span className="badge badge-warning">قريب الموعد</span>
              <span className="badge badge-info">جديد</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="alert alert-success" role="status"><Icon name="success" /><div><strong>تم رفع الملف</strong>بنبدأ تلخيصه الحين، بيوصلك إشعار إذا خلص.</div></div>
              <div className="alert alert-error" role="alert"><Icon name="error" /><div><strong>ما قدرنا نرفع الملف</strong>حجم الملف أكبر من 20 ميجا. جرّب ملف أصغر.</div></div>
              <div className="alert alert-warning" role="status"><Icon name="alert" /><div><strong>باقي يوم على التجربة</strong>اشترك قبل بكرة عشان ما توقف ميزاتك.</div></div>
              <div className="alert alert-info" role="status"><Icon name="info" /><div><strong>معلومة</strong>تقدر تسحب الملف وتفلته هنا بدل زر الرفع.</div></div>
            </div>
          </div>
        </Section>

        <Section title="البطاقات">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="card card-hover flex flex-col gap-3 p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary"><Icon name="book" /></div>
                <div className="flex-1">
                  <div className="t-md font-semibold">مبادئ الإحصاء</div>
                  <div className="t-xs t-muted">12 ملف · 3 اختبارات</div>
                </div>
                <button className="btn btn-text btn-icon !w-9 !min-h-9" aria-label="خيارات"><Icon name="more" size={18} /></button>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full w-2/3 rounded-full bg-primary" /></div>
              <div className="t-xs t-muted">أنجزت 66% من المادة</div>
            </div>
            <div className="card flex flex-col gap-1 p-5">
              <div className="flex items-center gap-2 t-sm t-muted"><Icon name="flame" size={18} className="text-warning" />أيام متتالية</div>
              <div className="t-h1">12</div>
              <div className="t-xs text-success">+3 عن الأسبوع الماضي</div>
            </div>
            <div className="card flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between">
                <span className="badge badge-warning">بكرة</span>
                <span className="t-xs t-muted">10:00 ص</span>
              </div>
              <div className="t-md font-semibold">تسليم واجب البرمجة 2</div>
              <div className="t-sm t-muted">رفع الحل على البلاك بورد قبل الموعد.</div>
              <label className="check mt-auto"><input type="checkbox" />خلصته</label>
            </div>
          </div>
        </Section>

        <Section title="الجداول">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>الطالب</th><th>الباقة</th><th>الحالة</th><th>تاريخ الانضمام</th><th aria-label="إجراءات" /></tr>
              </thead>
              <tbody>
                {[
                  ["سارة القحطاني", "مميزة", "success", "مفعّل", "12 ديسمبر"],
                  ["محمد الشهري", "تجربة", "warning", "بانتظار الموافقة", "14 ديسمبر"],
                  ["نورة عسيري", "مجانية", "error", "موقوف", "2 نوفمبر"],
                ].map(([n, p, k, s, d]) => (
                  <tr key={n}>
                    <td className="font-semibold">{n}</td>
                    <td>{p}</td>
                    <td><span className={`badge badge-${k}`}>{s}</span></td>
                    <td className="t-muted">{d}</td>
                    <td className="text-end"><button className="btn btn-text btn-sm">تعديل</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="القوائم والتبويبات والنوافذ">
          <MenusDemo />
        </Section>

        <Section title="حالات الشاشة" note="كل صفحة لازم يكون لها شكل وهي تحمّل، ولما تكون فاضية، ولما يصير خطأ.">
          <StatesDemo />
        </Section>

        <Section title="إعداد المظهر" note="هذا اللي بيظهر في صفحة الإعدادات. أول زيارة تتبع الجهاز، وبعدها نحفظ اختيار الطالب.">
          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="t-md font-semibold">المظهر</div>
              <div className="t-sm t-muted">اختر الوضع اللي يريح عينك.</div>
            </div>
            <ThemePicker />
          </div>
        </Section>
      </main>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="t-h2">{title}</h2>
        {note && <p className="t-sm t-muted mt-1 max-w-3xl">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="t-xs t-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

function Swatch({ bg, name, token, hex }: { bg: string; name: string; token: string; hex: string }) {
  return (
    <div className="card overflow-hidden">
      <div className="h-16 border-b border-border" style={{ background: bg }} />
      <div className="p-3">
        <div className="t-sm font-semibold">{name}</div>
        <div className="t-xs t-muted flex justify-between gap-2" dir="ltr"><span>{hex}</span><span>{token}</span></div>
      </div>
    </div>
  );
}

/** The same small screen drawn in both modes at once, whatever the page's own mode. */
function BothModes() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {(["light", "dark"] as const).map((m) => (
        <div key={m} data-theme={m} className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-border bg-bg p-5 text-text">
          <div className="flex items-center justify-between">
            <span className="t-sm font-semibold">{m === "light" ? "الوضع الفاتح" : "الوضع الداكن"}</span>
            <Icon name={m === "light" ? "sun" : "moon"} size={18} />
          </div>
          <div className="card flex flex-col gap-3 p-4">
            <div className="t-h3">صباح الخير، سارة 👋</div>
            <div className="t-sm t-muted">عندك 3 مهام اليوم واختبار بعد يومين.</div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary btn-sm">ابدأ جلسة مذاكرة</button>
              <button className="btn btn-ghost btn-sm">جدولي</button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="badge badge-success">نجاح</span>
            <span className="badge badge-error">خطأ</span>
            <span className="badge badge-warning">تحذير</span>
            <span className="badge badge-info">معلومة</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function FieldsDemo() {
  const [on, setOn] = useState(true);
  return (
    <div className="card grid gap-5 p-5 md:grid-cols-2">
      <label className="field">
        <span className="field-label">البريد الإلكتروني (اختياري)</span>
        <input className="input" type="email" placeholder="name@example.com" dir="ltr" />
        <span className="field-hint">نستخدمه بس لو نسيت كلمة المرور.</span>
      </label>
      <label className="field">
        <span className="field-label">كلمة المرور</span>
        <input className="input" type="password" defaultValue="123" aria-invalid="true" />
        <span className="field-error">كلمة المرور قصيرة، لازم 8 خانات على الأقل.</span>
      </label>
      <label className="field">
        <span className="field-label">الكلية</span>
        <select className="input" defaultValue="cs">
          <option value="cs">علوم الحاسب</option>
          <option value="eng">الهندسة</option>
          <option value="med">الطب</option>
        </select>
      </label>
      <label className="field">
        <span className="field-label">الرقم الجامعي</span>
        <input className="input" defaultValue="441234567" disabled />
        <span className="field-hint">ما يتغيّر بعد التسجيل.</span>
      </label>
      <div className="field">
        <span className="field-label">بحث</span>
        <div className="relative">
          <Icon name="search" size={18} className="t-muted pointer-events-none absolute top-1/2 -translate-y-1/2 [inset-inline-start:14px]" />
          <input className="input !ps-10" placeholder="ابحث في ملفاتك…" />
        </div>
      </div>
      <label className="field">
        <span className="field-label">ملاحظة</span>
        <textarea className="input" placeholder="اكتب ملاحظتك هنا…" />
      </label>
      <div className="flex flex-wrap items-center gap-6 md:col-span-2">
        <label className="check"><input type="checkbox" defaultChecked />ذكّرني قبل الموعد</label>
        <label className="check"><input type="radio" name="r" defaultChecked />يومي</label>
        <label className="check"><input type="radio" name="r" />أسبوعي</label>
        <div className="flex items-center gap-3 t-sm">
          <button className="switch" role="switch" aria-checked={on} aria-label="الإشعارات" onClick={() => setOn(!on)} />
          الإشعارات {on ? "مفعّلة" : "مقفلة"}
        </div>
      </div>
    </div>
  );
}

function MenusDemo() {
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState(false);
  const [tab, setTab] = useState(0);
  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);
  return (
    <div className="card flex flex-col gap-6 p-5">
      <Row label="تبويبات">
        <div className="tabs" role="tablist">
          {["الملفات", "الملخصات", "الاختبارات"].map((t, i) => (
            <button key={t} className="tab" role="tab" aria-selected={tab === i} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>
      </Row>
      <div className="flex flex-wrap items-start gap-6">
        <Row label="قائمة منسدلة">
          <div className="relative">
            <button className="btn btn-ghost" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              خيارات الملف <Icon name="chevronDown" size={16} />
            </button>
            {menu && (
              <div className="menu absolute top-full z-10 mt-2 [inset-inline-start:0]" role="menu">
                <button className="menu-item" role="menuitem" onClick={() => setMenu(false)}><Icon name="sparkle" size={18} />لخّص الملف</button>
                <button className="menu-item" role="menuitem" onClick={() => setMenu(false)}><Icon name="check" size={18} />سوّ اختبار</button>
                <button className="menu-item" role="menuitem" onClick={() => setMenu(false)}><Icon name="edit" size={18} />إعادة تسمية</button>
                <div className="menu-sep" />
                <button className="menu-item menu-item-danger" role="menuitem" onClick={() => setMenu(false)}><Icon name="trash" size={18} />حذف</button>
              </div>
            )}
          </div>
        </Row>
        <Row label="نافذة منبثقة">
          <button className="btn btn-primary" onClick={() => setModal(true)}>افتح النافذة</button>
        </Row>
      </div>
      {/* Menu drawn open, so it shows in screenshots too. */}
      <Row label="شكل القائمة وهي مفتوحة">
        <div className="menu w-64" role="presentation">
          <div className="menu-item"><Icon name="user" size={18} />الملف الشخصي</div>
          <div className="menu-item"><Icon name="settings" size={18} />الإعدادات</div>
          <div className="menu-sep" />
          <div className="menu-item menu-item-danger"><Icon name="logout" size={18} />تسجيل الخروج</div>
        </div>
      </Row>
      {modal && (
        <div className="overlay" onClick={() => setModal(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="m-title" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-border p-5">
              <h3 id="m-title" className="t-h3 flex-1">حذف الملف؟</h3>
              <button className="btn btn-text btn-icon !w-9 !min-h-9" onClick={() => setModal(false)} aria-label="إغلاق"><Icon name="x" size={18} /></button>
            </div>
            <div className="t-md t-muted p-5">بينحذف الملف وملخصه واختباراته، وما تقدر ترجعها.</div>
            <div className="flex justify-end gap-3 border-t border-border p-4">
              <button className="btn btn-ghost" onClick={() => setModal(false)}>إلغاء</button>
              <button className="btn btn-danger" onClick={() => setModal(false)}>احذف</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatesDemo() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="card flex flex-col gap-4 p-5" aria-busy="true" aria-label="جاري التحميل">
        <span className="t-xs t-muted">جاري التحميل</span>
        <div className="flex items-center gap-3">
          <div className="skeleton h-11 w-11 !rounded-[var(--radius-md)]" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="skeleton h-3.5 w-3/4" />
            <div className="skeleton h-3 w-1/2" />
          </div>
        </div>
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-5/6" />
        <div className="skeleton h-9 w-28" />
      </div>
      <div className="card">
        <div className="state">
          <div className="state-icon bg-primary-soft text-primary"><Icon name="inbox" size={28} /></div>
          <div className="t-h3">ما رفعت ملفات للحين</div>
          <p className="t-sm t-muted max-w-xs">ارفع أول ملف لمادتك، ونلخصه ونسوي لك منه اختبار.</p>
          <button className="btn btn-primary mt-1"><Icon name="upload" size={18} />رفع ملف</button>
        </div>
      </div>
      <div className="card">
        <div className="state">
          <div className="state-icon bg-error-bg text-error"><Icon name="cloudOff" size={28} /></div>
          <div className="t-h3">صار خطأ في الاتصال</div>
          <p className="t-sm t-muted max-w-xs">تأكد من الإنترنت وجرّب مرة ثانية. ملفاتك محفوظة.</p>
          <button className="btn btn-ghost mt-1">إعادة المحاولة</button>
        </div>
      </div>
    </div>
  );
}
