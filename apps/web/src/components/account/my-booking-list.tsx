import { formatCalendarDate, type MyBooking } from "@clube/contracts";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { BookingBadge } from "@/components/account/booking-badge";
import { BikePhoto } from "@/components/ui/bike-photo";
import { account } from "@/content/account";
import { formatCents } from "@/lib/money";

const text = account.bookings;

/** Cartões com a foto, como os do catálogo. O cartão inteiro abre a reserva. */
export function MyBookingList({ bookings }: { bookings: MyBooking[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {bookings.map((booking) => (
        <li
          key={booking.id}
          className="relative overflow-hidden rounded-card border border-panel-border bg-surface transition-shadow hover:shadow-lift"
        >
          <div className="relative h-40">
            <BikePhoto
              src={booking.imageUrl}
              alt=""
              category={null}
              caption=""
              sizes="(min-width: 64rem) 22rem, (min-width: 48rem) 50vw, 100vw"
            />
            <span className="absolute top-4 left-4">
              <BookingBadge booking={booking} />
            </span>
          </div>
          <div className="p-5 text-sm">
            <h3 className="font-semibold text-lg">
              <Link
                href={`/app/reservas/${booking.id}`}
                className="wrap-anywhere after:absolute after:inset-0"
              >
                {booking.modelName}
              </Link>
            </h3>
            <p className="mt-1 tabular-nums">
              {formatCalendarDate(booking.startDate)} a {formatCalendarDate(booking.endDate)}
            </p>
            <div className="mt-4 flex items-end justify-between gap-3 border-panel-border border-t pt-4">
              <strong className="text-base tabular-nums">{formatCents(booking.totalCents)}</strong>
              <span aria-hidden="true" className="flex items-center gap-1.5 font-bold text-xs">
                {text.open}
                <ArrowUpRight className="size-3.5" />
              </span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
