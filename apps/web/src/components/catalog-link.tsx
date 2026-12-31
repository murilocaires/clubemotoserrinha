"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

/** Volta ao catálogo com as datas e a categoria que estão na URL agora. */
export function CatalogLink({ className, children }: { className: string; children: ReactNode }) {
  const query = useSearchParams().toString();
  return (
    <Link href={query ? `/motos?${query}` : "/motos"} className={className}>
      {children}
    </Link>
  );
}
