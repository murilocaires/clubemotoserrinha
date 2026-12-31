import type { ReactNode } from "react";

/** Largura e respiro das páginas internas. */
export function PageSection({ children }: { children: ReactNode }) {
  return <div className="wrap pt-6 pb-12 md:pt-9 md:pb-20">{children}</div>;
}
