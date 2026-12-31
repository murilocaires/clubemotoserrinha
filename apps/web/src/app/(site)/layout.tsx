import Link from "next/link";
import type { ReactNode } from "react";
import { home } from "@/content/home";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bg-surface-strong text-text-on-strong">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4 py-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-semibold focus-visible:outline-action"
          >
            {home.brand}
          </Link>
          <span className="text-sm">{home.city}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">{children}</main>
    </>
  );
}
