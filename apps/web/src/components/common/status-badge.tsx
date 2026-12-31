import type { AdminBooking, BookingStatus } from "@clube/contracts";
import { panel } from "@/content/panel";

const tones = {
  PENDING: "bg-status-pending-soft text-status-pending",
  CONFIRMED: "bg-status-confirmed-soft text-status-confirmed",
  ACTIVE: "bg-status-active-soft text-status-active",
  COMPLETED: "bg-status-neutral-soft text-status-neutral",
  DECLINED: "bg-status-ended-soft text-status-ended",
  CANCELLED: "bg-status-ended-soft text-status-ended",
  LATE: "bg-danger-soft text-danger",
  EXPIRED: "bg-status-neutral-soft text-status-neutral",
} satisfies Record<BookingStatus | "LATE" | "EXPIRED", string>;

export function Badge({ tone, children }: { tone: keyof typeof tones; children: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-control px-2 py-1 font-medium text-xs ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

type StatusBadgeProps = { booking: Pick<AdminBooking, "status" | "isLate" | "isExpired"> };

/** Situação como a equipe vê. */
export function StatusBadge({ booking: { status, isLate, isExpired } }: StatusBadgeProps) {
  if (isLate) return <Badge tone="LATE">{panel.late}</Badge>;
  if (isExpired) return <Badge tone="EXPIRED">{panel.expired}</Badge>;
  return <Badge tone={status}>{panel.status[status]}</Badge>;
}
