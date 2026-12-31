import type { ReactNode } from "react";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      {/* Altura mínima: sem ela, o rodapé sobe durante o carregamento e a tela pula. */}
      <main className="min-h-dvh flex-1">{children}</main>
      <Footer />
    </>
  );
}
