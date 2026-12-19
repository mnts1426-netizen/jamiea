import type { IconName } from "@/components/Icon";
import { COMMUNITY_OPEN } from "@/lib/community";

/* The menu, in fixed groups so every page has one clear home.
   Pages another part of the work is still building are listed with ready: false and stay hidden until they exist. */

/** also: other pages that live under this item (shown as tabs on top), so the item stays lit there. */
export type NavItem = { key: string; href: string; icon: IconName; ready?: boolean; also?: string[] };
export type NavGroup = { key: "main" | "study" | "plan" | "progress" | "community" | "settings" | "owner"; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  { key: "main", items: [{ key: "home", href: "/dashboard", icon: "home" }] },
  {
    key: "study",
    items: [
      { key: "subjects", href: "/subjects", icon: "book" },
      // Files, summaries and quizzes are tabs of one page.
      { key: "myLibrary", href: "/my/files", icon: "file", also: ["/my"] },
      { key: "review", href: "/review", icon: "cards" },
      { key: "play", href: "/play", icon: "award" },
      // Writing tools and Feynman mode are tabs of the assistant.
      { key: "assistant", href: "/assistant", icon: "sparkle", also: ["/writing", "/feynman"] },
      { key: "focus", href: "/focus", icon: "target" },
      { key: "notebooks", href: "/notebooks", icon: "note" },
    ],
  },
  {
    key: "plan",
    items: [
      // The weekly schedule is a tab of the calendar.
      { key: "calendar", href: "/calendar", icon: "calendar", also: ["/schedule"] },
      { key: "tasks", href: "/tasks", icon: "check" },
    ],
  },
  {
    key: "progress",
    items: [
      { key: "grades", href: "/grades", icon: "chart" },
      // Points and statistics are tabs of one page.
      { key: "myProgress", href: "/progress", icon: "trend", also: ["/stats"] },
    ],
  },
  {
    key: "community",
    items: [
      // Paused at the owner's request (lib/community.ts); the pages stay in the code.
      { key: "groups", href: "/groups", icon: "users", ready: COMMUNITY_OPEN },
      { key: "library", href: "/library", icon: "library", ready: COMMUNITY_OPEN },
    ],
  },
];

/** Personal settings sit at the bottom of the menu, above the owner's pages. */
export const SETTINGS_GROUP: NavGroup = { key: "settings", items: [
    { key: "account", href: "/account", icon: "user" },
    { key: "budget", href: "/budget", icon: "wallet" },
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
