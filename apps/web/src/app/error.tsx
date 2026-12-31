"use client";

import { LoadError } from "@/components/load-error";
import { panel } from "@/content/panel";

/** Fica fora do menu: pega também a falha do próprio layout do painel. */
export default function ErrorPage() {
  return (
    <main>
      <LoadError text={panel.loadError} />
    </main>
  );
}
