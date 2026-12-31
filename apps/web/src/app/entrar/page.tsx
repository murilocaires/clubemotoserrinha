import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessCard, AccessSwitch } from "@/components/account/access-card";
import { LoginForm } from "@/components/account/login-form";
import { account } from "@/content/account";
import { homeOf } from "@/lib/home-of";
import { getSessionUser } from "@/lib/session-api";

const text = account.login;
export const metadata: Metadata = { title: text.title };

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(homeOf(user.role));

  return (
    <AccessCard title={text.title} text={text.text}>
      <LoginForm />
      <p className="mt-5 text-text-muted text-xs leading-relaxed">{text.forgot}</p>
      <AccessSwitch question={text.noAccount} href="/criar-conta" label={text.register} />
    </AccessCard>
  );
}
