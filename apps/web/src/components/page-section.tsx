import type { ReactNode } from "react";

/** Largura e respiro do conteúdo. Fica fora do layout porque a faixa de abertura vai de borda a borda. */
export function PageSection({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl px-4 py-6 md:py-10">{children}</div>;
}
