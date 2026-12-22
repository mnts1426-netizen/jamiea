import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { COMMUNITY_OPEN } from "@/lib/community";

/** Paused for now (see lib/community.ts): old links land on the home page. */
export default function Layout({ children }: { children: ReactNode }) {
  if (!COMMUNITY_OPEN) redirect("/dashboard");
  return children;
}
