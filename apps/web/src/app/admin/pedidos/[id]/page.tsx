import { canChangeDates, countDays, formatCalendarDate, todayInBahia } from "@clube/contracts";
import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingActions } from "@/components/admin/booking-actions";
import { BookingList } from "@/components/admin/booking-list";
import { ContactEditor } from "@/components/admin/contact-editor";
import { DatesEditor } from "@/components/admin/dates-editor";
import { PasswordLink } from "@/components/admin/password-link";
import { BackLink } from "@/components/common/back-link";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { StatusBadge } from "@/components/common/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { DataList } from "@/components/ui/data-list";
import { bike } from "@/content/bike";
import { panel } from "@/content/panel";
import { getBooking } from "@/lib/admin-api";
import { formatMoment, formatPhone } from "@/lib/format";
import { formatCents } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";

const text = panel.booking;
type Props = PageProps<"/admin/pedidos/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const booking = await getBooking((await params).id);
  return { title: booking ? text.title(booking.code) : text.notFound.title };
}

export default async function BookingPage({ params }: Props) {
  const booking = await getBooking((await params).id);
  if (!booking) notFound();
  const conversation = whatsappLink(booking);
  const days = countDays(booking);
  const isCounter = booking.history.some(({ action }) => action === "create");

  return (
    <>
      <BackLink href="/admin/pedidos" label={text.back} />
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-semibold text-[1.8125rem]">{text.title(booking.code)}</h1>
        <StatusBadge booking={booking} />
      </div>
      <p className="mt-2 text-sm text-text-muted">
        {text.received(formatMoment(booking.createdAt))}
      </p>

      <div className="mt-6 grid gap-x-6 gap-y-7 xl:grid-cols-[1.4fr_1fr]">
        <BookingActions booking={booking} />

        <PanelBox title={text.customer}>
          <div className={`p-5 text-sm ${boxClass}`}>
            <p className="wrap-anywhere font-semibold text-base">
              {booking.customerName ?? panel.noContact}
            </p>
            {booking.customerPhone && (
              <p className="mt-1 tabular-nums">{formatPhone(booking.customerPhone)}</p>
            )}
            {conversation ? (
              <a
                href={conversation}
                target="_blank"
                rel="noreferrer"
                className={`mt-4 w-full ${buttonVariants.secondary}`}
              >
                <MessageCircle aria-hidden="true" className="size-4.5" />
                {text.whatsapp}
              </a>
            ) : (
              <p className="mt-2 text-text-muted">{text.contactDeleted}</p>
            )}
            <ContactEditor booking={booking} />
            {booking.hasAccount && (
              <div className="mt-5 space-y-3 border-panel-border border-t pt-4">
                <p className="text-text-muted">{panel.passwordLink.hasAccount}</p>
                <PasswordLink bookingId={booking.id} />
              </div>
            )}
          </div>
        </PanelBox>

        <PanelBox title={text.rental}>
          <div className={`px-5 py-2 text-sm [&_dl]:border-0 ${boxClass}`}>
            <DataList
              items={[
                { label: text.fields.bike, value: booking.modelName },
                { label: text.fields.plate, value: booking.plate ?? text.noPlate },
                { label: text.fields.start, value: formatCalendarDate(booking.startDate) },
                {
                  label: text.fields.end,
                  value: `${formatCalendarDate(booking.endDate)} (${text.days(days)})`,
                },
                { label: text.fields.composition, value: bike.summary.composition(booking) },
                { label: text.fields.total, value: formatCents(booking.totalCents) },
              ]}
            />
            {canChangeDates(booking.status) && (
              <DatesEditor booking={booking} today={todayInBahia()} />
            )}
          </div>
        </PanelBox>

        <PanelBox title={text.history}>
          <ol className={`divide-y divide-panel-border px-5 text-sm ${boxClass}`}>
            {booking.history.map((entry) => (
              <li key={entry.id} className="py-3.5">
                <p className="font-medium">
                  {text.otherHistory[entry.action] ?? panel.status[entry.status]}
                  {entry.plate && ` · ${entry.plate}`}
                </p>
                {entry.dates && (
                  <p className="mt-0.5 tabular-nums">
                    {formatCalendarDate(entry.dates.startDate)} a{" "}
                    {formatCalendarDate(entry.dates.endDate)} ·{" "}
                    {formatCents(entry.dates.totalCents)}
                  </p>
                )}
                <p className="mt-0.5 text-text-muted text-xs">
                  {text.by(entry.userName, formatMoment(entry.createdAt))}
                </p>
              </li>
            ))}
            {!isCounter && (
              <li className="py-3.5">
                <p className="font-medium">{text.created}</p>
                <p className="mt-0.5 text-text-muted text-xs">{formatMoment(booking.createdAt)}</p>
              </li>
            )}
          </ol>
        </PanelBox>
      </div>

      {booking.otherBookings.length > 0 && (
        <div className="mt-7">
          <PanelBox title={text.otherBookings}>
            <BookingList bookings={booking.otherBookings} />
          </PanelBox>
        </div>
      )}
    </>
  );
}
