import { type MyBooking, PAGE_SIZE } from "@clube/contracts";
import Link from "next/link";
import { ClaimPending } from "@/components/account/claim-pending";
import { MyBookingList } from "@/components/account/my-booking-list";
import { countPages, Pagination, readPage } from "@/components/common/pagination";
import { Empty, PanelBox } from "@/components/common/panel-box";
import { buttonClass } from "@/components/ui/button";
import { account } from "@/content/account";
import { listMyBookings, requireCustomer } from "@/lib/account-api";

const text = account.bookings;
const urlFor = (page: number) => `/app?pagina=${page}`;

export default async function MyBookingsPage({ searchParams }: PageProps<"/app">) {
  const page = readPage((await searchParams).pagina);
  const [user, { current, past, pastTotal }] = await Promise.all([
    requireCustomer(),
    listMyBookings(page),
  ]);
  const pages = countPages({ page, total: pastTotal, size: PAGE_SIZE }, urlFor);
  const list = (bookings: MyBooking[]) => <MyBookingList bookings={bookings} />;

  return (
    <>
      <h1 className="wrap-anywhere font-semibold text-[1.8125rem]">
        {text.hello(user.name.split(" ")[0] ?? user.name)}
      </h1>
      <p className="mt-3 mb-7 text-sm text-text-muted">{text.text}</p>
      <ClaimPending />
      <div className="space-y-8">
        <PanelBox title={text.current}>
          {current.length > 0 ? (
            list(current)
          ) : (
            <>
              <Empty {...text.empty} />
              <Link href="/motos" className={`mt-4 max-sm:w-full ${buttonClass}`}>
                {text.action}
              </Link>
            </>
          )}
        </PanelBox>
        {past.length > 0 && (
          <PanelBox title={text.past}>
            {list(past)}
            <Pagination page={page} pages={pages} urlFor={urlFor} />
          </PanelBox>
        )}
      </div>
    </>
  );
}
