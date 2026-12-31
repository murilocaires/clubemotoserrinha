import { AGENDA_DAYS, type AgendaBike, formatCalendarDate } from "@clube/contracts";
import Link from "next/link";
import { boxClass } from "@/components/common/panel-box";
import { panel } from "@/content/panel";
import { type AgendaCell, agendaCells, agendaDays, waitingForLate } from "@/lib/agenda";
import { formatWeekday } from "@/lib/format";

const text = panel.agenda;
const tones = {
  CONFIRMED: "bg-status-confirmed-soft text-status-confirmed",
  ACTIVE: "bg-status-active-soft text-status-active",
  late: "bg-danger-soft text-danger",
  maintenance: "bg-status-maintenance-soft text-status-maintenance",
} as const;
const legend = [
  [panel.status.CONFIRMED, tones.CONFIRMED],
  [panel.status.ACTIVE, tones.ACTIVE],
  [panel.late, tones.late],
  [text.maintenance, tones.maintenance],
] as const;

type AgendaTableProps = { bikes: AgendaBike[]; startDate: string; today: string };

export function AgendaTable({ bikes, startDate, today }: AgendaTableProps) {
  const days = agendaDays(startDate, AGENDA_DAYS);
  const firstColumn =
    "sticky left-0 z-1 w-32 min-w-32 border-panel-border border-r px-3 text-left md:w-44 md:min-w-44 md:px-4.5";

  return (
    <>
      {/* Recebe foco para rolar de lado com o teclado. */}
      <section
        aria-label={text.table}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: região rolável precisa de foco.
        tabIndex={0}
        className={`relative overflow-x-auto! ${boxClass}`}
      >
        <table className="w-full min-w-200 table-fixed border-collapse text-xs">
          <thead>
            <tr className="bg-panel-head text-text-muted">
              <th scope="col" className={`bg-panel-head py-3.5 font-medium ${firstColumn}`}>
                {text.bike}
              </th>
              {days.map((day) => (
                <th
                  key={day}
                  scope="col"
                  aria-current={day === today ? "date" : undefined}
                  className="py-2.5 text-center font-medium aria-[current=date]:font-bold aria-[current=date]:text-text"
                >
                  <span className="block">{formatWeekday(day)}</span>
                  <span className="tabular-nums">{formatCalendarDate(day).slice(0, 5)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bikes.map((bike) => (
              <tr key={bike.id} className="border-panel-border border-t">
                <th scope="row" className={`bg-surface py-3 font-normal ${firstColumn}`}>
                  <strong className="block font-semibold tabular-nums">{bike.plate}</strong>
                  <span className="block truncate text-text-muted">{bike.modelName}</span>
                  {waitingForLate(bike, today).map(({ id, customerName, code, startDate }) => (
                    <Link
                      key={id}
                      href={`/admin/pedidos/${id}`}
                      className="wrap-anywhere mt-1 block py-1 font-medium text-danger underline underline-offset-3"
                    >
                      {text.waiting(
                        customerName ?? code,
                        formatCalendarDate(startDate).slice(0, 5),
                      )}
                    </Link>
                  ))}
                </th>
                {agendaCells(bike, days, today).map((cell) => (
                  <Cell key={cell.day} cell={cell} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <ul className="mt-4 flex flex-wrap gap-2.5 text-xs">
        {legend.map(([label, tone]) => (
          <li key={label} className={`rounded-control px-2 py-1 font-medium ${tone}`}>
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}

function Cell({ cell }: { cell: AgendaCell }) {
  if (cell.kind !== "booking") {
    const label = cell.kind === "free" ? text.free : text.maintenance;
    return (
      <td className="p-0.5">
        <span
          className={`grid h-11 place-items-center rounded-control ${cell.kind === "free" ? "text-text-muted" : tones.maintenance}`}
        >
          <span aria-hidden="true">{cell.kind === "free" ? "·" : "×"}</span>
          <span className="sr-only">{label}</span>
        </span>
      </td>
    );
  }
  const { booking, days } = cell;
  const status = booking.isLate ? panel.late : panel.status[booking.status];
  const label = text.cell({
    name: booking.customerName ?? panel.noContact,
    status,
    start: formatCalendarDate(booking.startDate),
    end: formatCalendarDate(booking.endDate),
  });
  return (
    <td colSpan={days} className="p-0.5">
      <Link
        href={`/admin/pedidos/${booking.id}`}
        aria-label={label}
        title={label}
        className={`flex h-11 items-center overflow-hidden md:justify-center rounded-control px-1.5 font-medium hover:underline ${booking.isLate ? tones.late : tones[booking.status]}`}
      >
        <span className="truncate">{booking.customerName?.split(" ")[0] ?? booking.code}</span>
      </Link>
    </td>
  );
}
