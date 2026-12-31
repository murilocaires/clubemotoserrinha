import Link from "next/link";
import { site } from "@/content/site";

export function Logo({ onStrong = false }: { onStrong?: boolean }) {
  return (
    <Link
      href="/"
      aria-label={site.logo.label}
      className={`inline-flex w-max flex-col leading-[0.8] ${onStrong ? "text-text-on-strong" : "text-surface-strong"}`}
    >
      <span className="font-extrabold text-[2.625rem] tracking-[-0.08em] lg:text-5xl">
        {site.logo.name}
        <span className={onStrong ? "text-action" : "text-brand-dot"}>.</span>
      </span>
      <span className="mt-2.5 pl-0.5 font-bold text-[0.5625rem] uppercase tracking-[0.2em]">
        {site.logo.descriptor}
      </span>
    </Link>
  );
}
