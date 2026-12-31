import { type AdminBooking, formatCalendarDate } from "@clube/contracts";
import Link from "next/link";
import { boxClass } from "@/components/common/panel-box";
import { StatusBadge } from "@/components/common/status-badge";
import { panel } from "@/content/panel";
import { formatMoment } from "@/lib/format";
import { formatCents } from "@/lib/money";

const { columns } = panel.bookings;
const grid = "md:grid md:grid-cols-[1.3fr_1.2fr_1.3fr_0.8fr_1.2fr] md:items-center md:gap-4";

/** Tabela no desktop e cartões no celular. A linha inteira abre o pedido. */
export function BookingList({ bookings }: { bookings: AdminBooking[] }) {
  return (
    <div className={boxClass}>
      <div
        aria-hidden="true"
        className={`hidden bg-panel-head px-4.5 py-3.5 text-text-muted text-xs ${grid}`}
      >
        {Object.values(columns).map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>
      <ul className="divide-y divide-panel-border md:border-panel-border md:border-t">
        {bookings.map((booking) => (
          <li
            key={booking.id}
            className={`relative px-4.5 py-4 text-sm hover:bg-panel-head max-md:space-y-1 ${grid}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={`/admin/pedidos/${booking.id}`}
                  className="wrap-anywhere font-semibold after:absolute after:inset-0"
                >
                  {booking.customerName ?? panel.noContact}
                </Link>
                <p className="mt-0.5 text-text-muted text-xs">
                  {booking.code} · {formatMoment(booking.createdAt)}
                </p>
              </div>
              <div className="md:hidden">
                <StatusBadge booking={booking} />
              </div>
            </div>
            <p className="min-w-0">
              {booking.modelName}
              {booking.plate && (
                <span className="text-text-muted text-xs md:block"> {booking.plate}</span>
              )}
            </p>
            <p className="tabular-nums">
              {formatCalendarDate(booking.startDate)} a {formatCalendarDate(booking.endDate)}
            </p>
            <p className="font-semibold tabular-nums">{formatCents(booking.totalCents)}</p>
            <div className="max-md:hidden">
              <StatusBadge booking={booking} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
