"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useX } from "@/lib/dictionary-extra";

type Key = keyof ReturnType<typeof useX>["nav"];

/** Pages that share one menu item: a row of links on top, so the menu stays short and nothing is lost. */
export function SectionTabs({ label, tabs, children }: { label: Key; tabs: { key: Key; href: string }[]; children: ReactNode }) {
  const x = useX();
  const path = usePathname();
  return (
    <div className="flex flex-col gap-5">
      <nav className="tabs self-start max-w-full overflow-x-auto" aria-label={x.nav[label]}>
        {tabs.map((t) => {
          const on = path === t.href || path.startsWith(`${t.href}/`);
          return (
            <Link key={t.href} href={t.href} className="tab whitespace-nowrap" aria-current={on ? "page" : undefined}>
              {x.nav[t.key]}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
