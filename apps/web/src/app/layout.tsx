import type { Metadata } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { home } from "@/content/home";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: home.brand, template: `%s | ${home.brand}` },
  description: home.description,
  // Fora dos buscadores até o lançamento (F4).
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // O código da CSP muda a cada resposta: nenhuma página pode ficar pronta desde o build.
  await connection();

  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
