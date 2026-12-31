import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountMenu } from "@/components/account/account-menu";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { account } from "@/content/account";
import { requireCustomer } from "@/lib/account-api";

export const metadata: Metadata = {
  title: account.menu.label,
  robots: { index: false, follow: false },
};

export default async function AccountLayout({ children }: { children: ReactNode }) {
  await requireCustomer();
  return (
    <>
      <Header />
      <div className="min-h-dvh flex-1 border-panel-border border-y bg-panel">
        <div className="wrap pt-6 pb-15 md:pt-9 md:pb-20">
          <AccountMenu />
          <main className="mt-7 md:mt-9">{children}</main>
        </div>
      </div>
      <Footer />
    </>
  );
}
