import { todayInBahia } from "@clube/contracts";
import { ArrowUpRight, ClipboardList, KeyRound, Motorbike, Undo2 } from "lucide-react";
import Link from "next/link";
import { BookingList } from "@/components/admin/booking-list";
import { Empty, PanelBox } from "@/components/common/panel-box";
import { panel } from "@/content/panel";
import { getOverview, requireAdmin } from "@/lib/admin-api";
import { formatLongDate } from "@/lib/format";

const text = panel.overview;

export default async function OverviewPage() {
  const [user, { counts, pending, today }] = await Promise.all([requireAdmin(), getOverview()]);
  const stats = [
    { ...text.counts.pending, value: counts.pending, Icon: ClipboardList, filter: "pendentes" },
    { ...text.counts.pickUps, value: counts.pickUpsToday, Icon: KeyRound, filter: "confirmadas" },
    { ...text.counts.returns, value: counts.returnsToday, Icon: Undo2, filter: "em-andamento" },
    { ...text.counts.active, value: counts.active, Icon: Motorbike, filter: "em-andamento" },
  ];

  return (
    <>
      <p className="eyebrow text-accent">{formatLongDate(todayInBahia())}</p>
      <h1 className="wrap-anywhere mt-3 mb-7 font-semibold text-[1.8125rem]">
        {text.hello(user.name.split(" ")[0] ?? user.name)}
      </h1>

      <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {stats.map(({ label, help, value, Icon, filter }) => (
          <li key={label}>
            <Link
              href={`/admin/pedidos?situacao=${filter}`}
              className="block h-full rounded-card border border-panel-border bg-surface p-4 transition-shadow hover:shadow-lift md:p-5"
            >
              <span className="flex items-center justify-between gap-2 text-text-muted text-xs">
                {label}
                <Icon aria-hidden="true" className="size-4.5 shrink-0 text-accent" />
              </span>
              <strong className="mt-3 mb-1.5 block font-medium text-[2.3125rem] tabular-nums leading-none tracking-tight">
                {value}
              </strong>
              <span className="text-text-muted text-xs">{help}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-7 space-y-7">
        <PanelBox
          title={text.pending}
          action={
            counts.pending > pending.length && (
              <Link
                href="/admin/pedidos?situacao=pendentes"
                className="inline-flex min-h-11 shrink-0 items-center gap-2 font-bold text-xs hover:underline"
              >
                {text.allPending}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            )
          }
        >
          {pending.length > 0 ? <BookingList bookings={pending} /> : <Empty {...text.noPending} />}
        </PanelBox>
        <PanelBox title={text.today}>
          {today.length > 0 ? <BookingList bookings={today} /> : <Empty {...text.noToday} />}
        </PanelBox>
      </div>
    </>
  );
}
