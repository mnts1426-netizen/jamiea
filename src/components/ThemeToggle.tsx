"use client";

import { Icon } from "@/components/Icon";
import { useI18n, useTheme, type ThemeChoice } from "@/components/Providers";

/** The sun/moon button for the top bar of every page. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const ar = useI18n().locale === "ar";
  const label = theme === "dark" ? (ar ? "التبديل إلى الوضع الفاتح" : "Switch to light mode") : ar ? "التبديل إلى الوضع الداكن" : "Switch to dark mode";
  return (
    <button className="btn btn-ghost btn-icon" onClick={toggle} aria-label={label} title={label}>
      <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
    </button>
  );
}

const CHOICES: { value: ThemeChoice; ar: string; en: string; icon: "sun" | "moon" | "settings" }[] = [
  { value: "light", ar: "فاتح", en: "Light", icon: "sun" },
  { value: "dark", ar: "داكن", en: "Dark", icon: "moon" },
  { value: "system", ar: "حسب الجهاز", en: "Match device", icon: "settings" },
];

/** The three-way choice for the settings page. */
export function ThemePicker() {
  const { choice, setChoice } = useTheme();
  const { locale } = useI18n();
  return (
    <div className="tabs" role="radiogroup" aria-label={locale === "ar" ? "مظهر المنصة" : "Theme"}>
      {CHOICES.map((c) => (
        <button
          key={c.value}
          className="tab inline-flex items-center gap-2"
          role="radio"
          aria-checked={choice === c.value}
          onClick={() => setChoice(c.value)}
        >
          <Icon name={c.icon} size={16} />
          {c[locale]}
        </button>
      ))}
    </div>
  );
}
