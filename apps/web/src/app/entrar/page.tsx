import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/site/logo";
import { panel } from "@/content/panel";
import { getSessionUser } from "@/lib/admin-api";

export const metadata: Metadata = { title: panel.login.title };

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user?.role === "ADMIN") redirect("/admin");

  return (
    <main className="grid min-h-dvh place-items-center bg-surface-strong px-4.5 py-10 [&>a:focus-visible]:outline-action">
      <div className="w-full max-w-104">
        <div className="flex justify-center [&_:focus-visible]:outline-action">
          <Logo onStrong />
        </div>
        <div className="mt-9 rounded-panel bg-surface p-6 md:p-9">
          <h1 className="font-bold text-2xl">{panel.login.title}</h1>
          <p className="mt-3 text-sm text-text-muted">{panel.login.text}</p>
          <LoginForm />
        </div>
        <p className="mt-6 text-center [&_:focus-visible]:outline-action">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-sm text-text-on-strong-muted hover:underline"
          >
            {panel.login.back}
          </Link>
        </p>
      </div>
    </main>
  );
}
