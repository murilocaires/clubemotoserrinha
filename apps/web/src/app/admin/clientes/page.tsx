import type { Metadata } from "next";
import { CustomerSearch } from "@/components/admin/customer-search";
import { PasswordLink } from "@/components/admin/password-link";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { panel } from "@/content/panel";

const text = panel.customers;
export const metadata: Metadata = { title: text.title };

export default function CustomersPage() {
  return (
    <>
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.text}</p>
      <CustomerSearch />
      <div className="mt-9 max-w-104">
        <PanelBox title={panel.passwordLink.title}>
          <div className={`space-y-4 p-5 text-sm ${boxClass}`}>
            <p className="text-text-muted">{panel.passwordLink.text}</p>
            <PasswordLink />
          </div>
        </PanelBox>
      </div>
    </>
  );
}
