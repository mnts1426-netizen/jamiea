"use client";

import Link from "next/link";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";

/** A wrong or old link: says so plainly and offers the way back, instead of the framework's English page. */
export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="card w-full max-w-md">
        <div className="state">
          <div className="state-icon bg-info-bg text-info"><Icon name="search" size={28} /></div>
          <h1 className="t-h3">{t.err.lost}</h1>
          <p className="t-md t-muted max-w-sm">{t.err.lostSub}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/dashboard" className="btn btn-primary">{t.err.home}</Link>
            <Link href="/search" className="btn btn-ghost">{t.err.search}</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
