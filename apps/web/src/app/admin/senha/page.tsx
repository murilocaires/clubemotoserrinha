import type { Metadata } from "next";
import { boxClass } from "@/components/common/panel-box";
import { PasswordForm } from "@/components/common/password-form";
import { panel } from "@/content/panel";

const text = panel.account;
export const metadata: Metadata = { title: text.title };

export default function PasswordPage() {
  return (
    <div className="max-w-120">
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.text}</p>
      <div className={`p-5 ${boxClass}`}>
        <PasswordForm userRole="ADMIN" />
      </div>
    </div>
  );
}
