import type { Metadata } from "next";
import { AccountForm } from "@/components/account/account-form";
import { DeleteAccount } from "@/components/account/delete-account";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { PasswordForm } from "@/components/common/password-form";
import { account } from "@/content/account";
import { getAccount } from "@/lib/account-api";

const text = account.data;
export const metadata: Metadata = { title: text.title };

export default async function AccountDataPage() {
  const data = await getAccount();
  const box = `p-5 md:p-6 ${boxClass}`;
  return (
    <>
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-7 text-sm text-text-muted">{text.text}</p>
      <div className="grid items-start gap-7 lg:grid-cols-2">
        <PanelBox title={text.contact}>
          <div className={box}>
            <AccountForm account={data} />
          </div>
        </PanelBox>
        <div className="space-y-7">
          <PanelBox title={text.password}>
            <div className={box}>
              <PasswordForm userRole="CUSTOMER" />
            </div>
          </PanelBox>
          <PanelBox title={account.remove.title}>
            <div className={box}>
              <DeleteAccount />
            </div>
          </PanelBox>
        </div>
      </div>
    </>
  );
}
