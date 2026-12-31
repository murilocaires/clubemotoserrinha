import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/site/logo";
import { account } from "@/content/account";

type AccessCardProps = { title: string; text: string; children: ReactNode };

/** Cartão branco sobre o verde: entrar, criar conta e nova senha. */
export function AccessCard({ title, text, children }: AccessCardProps) {
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-strong px-4.5 py-10 [&>a:focus-visible]:outline-action">
      <div className="w-full max-w-104">
        <div className="flex justify-center [&_:focus-visible]:outline-action">
          <Logo onStrong />
        </div>
        <div className="mt-9 rounded-panel bg-surface p-6 md:p-9">
          <h1 className="font-bold text-2xl">{title}</h1>
          <p className="mt-3 text-sm text-text-muted">{text}</p>
          {children}
        </div>
        <p className="mt-6 text-center [&_:focus-visible]:outline-action">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-sm text-text-on-strong-muted hover:underline"
          >
            {account.login.back}
          </Link>
        </p>
      </div>
    </main>
  );
}

/** "Ainda não tem conta? Criar conta" */
export function AccessSwitch({
  question,
  href,
  label,
}: Record<"question" | "href" | "label", string>) {
  return (
    <p className="mt-5 border-border border-t pt-3 text-center text-sm">
      {question}{" "}
      <Link
        href={href}
        className="inline-flex min-h-11 items-center font-bold underline underline-offset-3"
      >
        {label}
      </Link>
    </p>
  );
}
