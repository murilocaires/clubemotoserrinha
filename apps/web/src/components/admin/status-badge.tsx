import type { AdminBooking, BookingStatus } from "@clube/contracts";
import { panel } from "@/content/panel";

const tones: Record<BookingStatus, string> = {
  PENDING: "bg-status-pending-soft text-status-pending",
  CONFIRMED: "bg-status-confirmed-soft text-status-confirmed",
  ACTIVE: "bg-status-active-soft text-status-active",
  COMPLETED: "bg-status-neutral-soft text-status-neutral",
  DECLINED: "bg-status-ended-soft text-status-ended",
  CANCELLED: "bg-status-ended-soft text-status-ended",
};

type StatusBadgeProps = { booking: Pick<AdminBooking, "status" | "isLate"> };

export function StatusBadge({ booking: { status, isLate } }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-control px-2 py-1 font-medium text-xs ${isLate ? "bg-danger-soft text-danger" : tones[status]}`}
    >
      {isLate ? panel.late : panel.status[status]}
    </span>
  );
}
