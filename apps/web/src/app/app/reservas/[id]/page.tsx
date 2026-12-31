import { formatCalendarDate } from "@clube/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingBadge } from "@/components/account/booking-badge";
import { CancelBooking } from "@/components/account/cancel-booking";
import { BackLink } from "@/components/common/back-link";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { BikePhoto } from "@/components/ui/bike-photo";
import { buttonVariants } from "@/components/ui/button";
import { DataList } from "@/components/ui/data-list";
import { account, stateOf } from "@/content/account";
import { bike } from "@/content/bike";
import { site } from "@/content/site";
import { getMyBooking } from "@/lib/account-api";
import { formatMoment } from "@/lib/format";
import { formatCents } from "@/lib/money";

const text = account.booking;
type Props = PageProps<"/app/reservas/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const booking = await getMyBooking((await params).id);
  return { title: booking ? text.title(booking.code) : text.notFound.title };
}

export default async function MyBookingPage({ params }: Props) {
  const booking = await getMyBooking((await params).id);
  if (!booking) notFound();
  const state = account.states[stateOf(booking)];
  const isOver =
    booking.isExpired || ["COMPLETED", "DECLINED", "CANCELLED"].includes(booking.status);

  return (
    <>
      <BackLink href="/app" label={text.back} />
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-semibold text-[1.8125rem]">{text.title(booking.code)}</h1>
        <BookingBadge booking={booking} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className={`self-start ${boxClass}`}>
          <div className="h-55 md:h-75">
            <BikePhoto
              src={booking.imageUrl}
              alt={booking.modelName}
              category={null}
              caption={bike.photo}
              sizes="(min-width: 64rem) 40rem, 100vw"
              priority
            />
          </div>
          <div className="p-5 md:p-7">
            <h2 className="font-semibold text-xl">{state.title}</h2>
            <p className="mt-2 text-sm text-text-muted leading-relaxed">{state.text}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {isOver && (
                <Link href="/motos" className={`max-sm:w-full ${buttonVariants.primary}`}>
                  {text.another}
                </Link>
              )}
              <a
                href={site.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className={`max-sm:w-full ${buttonVariants.secondary}`}
              >
                {text.contact}
              </a>
            </div>
            <CancelBooking id={booking.id} canCancel={booking.canCancel} />
          </div>
        </div>

        <PanelBox title={text.details}>
          <div className={`px-5 py-2 text-sm [&_dl]:border-0 ${boxClass}`}>
            <DataList
              items={[
                { label: text.fields.bike, value: booking.modelName },
                ...(booking.plate ? [{ label: text.fields.plate, value: booking.plate }] : []),
                { label: text.fields.start, value: formatCalendarDate(booking.startDate) },
                { label: text.fields.end, value: formatCalendarDate(booking.endDate) },
                { label: text.fields.composition, value: bike.summary.composition(booking) },
                { label: text.fields.total, value: formatCents(booking.totalCents) },
                { label: text.fields.created, value: formatMoment(booking.createdAt) },
              ]}
            />
          </div>
        </PanelBox>
      </div>
    </>
  );
}
