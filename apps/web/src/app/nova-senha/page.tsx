import type { Metadata } from "next";
import { AccessCard } from "@/components/account/access-card";
import { ResetForm } from "@/components/account/reset-form";
import { account } from "@/content/account";

const text = account.reset;
export const metadata: Metadata = { title: text.title };

export default function ResetPage() {
  return (
    <AccessCard title={text.title} text={text.text}>
      <ResetForm />
    </AccessCard>
  );
}
