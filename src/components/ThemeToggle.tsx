"use client";

import { Icon } from "@/components/Icon";
import { useTheme, type ThemeChoice } from "@/components/Providers";

/** The sun/moon button for the top bar of every page. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const label = theme === "dark" ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن";
  return (
    <button className="btn btn-ghost btn-icon" onClick={toggle} aria-label={label} title={label}>
      <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
    </button>
  );
}

const CHOICES: { value: ThemeChoice; label: string; icon: "sun" | "moon" | "settings" }[] = [
  { value: "light", label: "فاتح", icon: "sun" },
  { value: "dark", label: "داكن", icon: "moon" },
  { value: "system", label: "حسب الجهاز", icon: "settings" },
];

/** The three-way choice for the settings page. */
export function ThemePicker() {
  const { choice, setChoice } = useTheme();
  return (
    <div className="tabs" role="radiogroup" aria-label="مظهر المنصة">
      {CHOICES.map((c) => (
        <button
          key={c.value}
          className="tab inline-flex items-center gap-2"
          role="radio"
          aria-checked={choice === c.value}
          onClick={() => setChoice(c.value)}
        >
          <Icon name={c.icon} size={16} />
          {c.label}
        </button>
      ))}
    </div>
  );
}
