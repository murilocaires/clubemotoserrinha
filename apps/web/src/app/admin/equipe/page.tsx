import type { Metadata } from "next";
import { StaffEditor } from "@/components/admin/staff-editor";
import { panel } from "@/content/panel";
import { listStaff, requireAdmin } from "@/lib/admin-api";

const text = panel.staff;
export const metadata: Metadata = { title: text.title };

export default async function StaffPage() {
  await requireAdmin();
  const members = await listStaff();
  return (
    <div className="max-w-176">
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.text}</p>
      <StaffEditor members={members} />
    </div>
  );
}
