import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BookingAlert } from "@/components/admin/booking-alert";
import { AdminMenu, MobileAdminMenu } from "@/components/admin/menu";
import { panel } from "@/content/panel";
import { site } from "@/content/site";
import { getOverview, requireStaff } from "@/lib/admin-api";

export const metadata: Metadata = { title: panel.title };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireStaff();
  const { counts } = await getOverview();
  const menu = <AdminMenu user={user} pendingCount={counts.pending} />;

  return (
    <div className="flex min-h-dvh flex-1 bg-panel">
      <aside className="sticky top-0 h-dvh w-62.5 shrink-0 overflow-y-auto bg-surface-strong max-lg:hidden">
        {menu}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-panel-border border-b bg-surface px-4.5 text-sm lg:h-19.5 lg:px-9">
          <MobileAdminMenu>{menu}</MobileAdminMenu>
          <span className="font-bold">{panel.title}</span>
          <span className="ml-auto text-text-muted text-xs max-md:hidden">{site.city}</span>
          <BookingAlert />
        </header>
        <main className="min-w-0 flex-1 px-4.5 pt-7 pb-15 md:px-6 lg:px-9 lg:pt-9.5">
          {children}
        </main>
      </div>
    </div>
  );
}
