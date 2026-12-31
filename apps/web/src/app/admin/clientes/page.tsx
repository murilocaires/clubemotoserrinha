import type { Metadata } from "next";
import { CustomerSearch } from "@/components/admin/customer-search";
import { panel } from "@/content/panel";

const text = panel.customers;
export const metadata: Metadata = { title: text.title };

export default function CustomersPage() {
  return (
    <>
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.text}</p>
      <CustomerSearch />
    </>
  );
}
