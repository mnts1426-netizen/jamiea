import type { IconName } from "@/components/Icon";

/* The menu, in fixed groups so every page has one clear home.
   Pages another part of the work is still building are listed with ready: false and stay hidden until they exist. */

export type NavItem = { key: string; href: string; icon: IconName; ready?: boolean };
export type NavGroup = { key: "main" | "study" | "plan" | "progress" | "community" | "settings" | "owner"; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  { key: "main", items: [{ key: "home", href: "/dashboard", icon: "home" }] },
  {
    key: "study",
    items: [
      { key: "subjects", href: "/subjects", icon: "book" },
      { key: "myFiles", href: "/my/files", icon: "file" },
      { key: "mySummaries", href: "/my/summaries", icon: "note" },
      { key: "myQuizzes", href: "/my/quizzes", icon: "check" },
      { key: "review", href: "/review", icon: "cards" },
      { key: "play", href: "/play", icon: "award" },
      { key: "assistant", href: "/assistant", icon: "sparkle" },
      { key: "writing", href: "/writing", icon: "edit" },
      { key: "feynman", href: "/feynman", icon: "bulb" },
      { key: "focus", href: "/focus", icon: "target" },
      { key: "notebooks", href: "/notebooks", icon: "note" },
    ],
  },
  {
    key: "plan",
    items: [
      { key: "schedule", href: "/schedule", icon: "clock" },
      { key: "calendar", href: "/calendar", icon: "calendar" },
      { key: "tasks", href: "/tasks", icon: "check" },
      { key: "budget", href: "/budget", icon: "wallet" },
    ],
  },
  {
    key: "progress",
    items: [
      { key: "grades", href: "/grades", icon: "chart" },
      { key: "stats", href: "/stats", icon: "trend" },
      { key: "progressPoints", href: "/progress", icon: "flame" },
    ],
  },
  {
    key: "community",
    items: [
      // Hidden for now at the owner's request; the pages stay in the code.
      { key: "groups", href: "/groups", icon: "users", ready: false },
      { key: "library", href: "/library", icon: "library", ready: false },
    ],
  },
];

/** Personal settings sit at the bottom of the menu, above the owner's pages. */
export const SETTINGS_GROUP: NavGroup = { key: "settings", items: [
    { key: "account", href: "/account", icon: "user" },
    { key: "appearance", href: "/appearance", icon: "settings" },
    { key: "data", href: "/data", icon: "inbox" },
    { key: "usage", href: "/usage", icon: "chart" },
    { key: "plans", href: "/plans", icon: "star" },
    { key: "invite", href: "/invite", icon: "users" },
  ],
};

export const OWNER_GROUP: NavGroup = {
  key: "owner",
  items: [
    { key: "admin", href: "/admin", icon: "shield" },
    { key: "reports", href: "/admin/reports", icon: "alert" },
  ],
};

/** The four pages on the phone's bottom bar; everything else opens from "More". */
export const PHONE_BAR = ["home", "subjects", "review", "tasks"];

export const visible = (groups: NavGroup[]) =>
  groups.map((g) => ({ ...g, items: g.items.filter((i) => i.ready !== false) })).filter((g) => g.items.length);
