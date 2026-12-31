import type { Metadata } from "next";
import type { ReactNode } from "react";
import { home } from "@/content/home";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: home.brand, template: `%s | ${home.brand}` },
  description: home.description,
  // Fora dos buscadores até o lançamento (F4).
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
