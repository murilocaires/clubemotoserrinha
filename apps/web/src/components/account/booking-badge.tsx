import type { MyBooking } from "@clube/contracts";
import { Badge } from "@/components/common/status-badge";
import { account, stateOf } from "@/content/account";

export function BookingBadge({ booking }: { booking: MyBooking }) {
  const state = stateOf(booking);
  return <Badge tone={state}>{account.states[state].label}</Badge>;
}
