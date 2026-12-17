/* The platform's own look: what every student sees until they pick their own in "مظهري".
   The owner chose it (teal, deep surfaces, sharp corners, Rubik, grid background, glow, dark mode).
   A student's own choice is saved to their account only and never changes anyone else's look. */
export const SITE_LOOK = {
  accent: "teal",
  surface: "deep",
  radius: "sharp",
  font: "rubik",
  bg: "grid",
  scale: 1,
  glass: false,
  glow: true,
} as const;

export const SITE_THEME: "light" | "dark" = "dark";
