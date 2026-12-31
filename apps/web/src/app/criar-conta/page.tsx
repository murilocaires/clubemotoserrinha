import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessCard, AccessSwitch } from "@/components/account/access-card";
import { RegisterForm } from "@/components/account/register-form";
import { account } from "@/content/account";
import { homeOf } from "@/lib/home-of";
import { getSessionUser } from "@/lib/session-api";

const text = account.register;
export const metadata: Metadata = { title: text.title };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect(homeOf(user.role));

  return (
    <AccessCard title={text.title} text={text.text}>
      <RegisterForm />
      <AccessSwitch question={text.hasAccount} href="/entrar" label={text.login} />
    </AccessCard>
  );
}
