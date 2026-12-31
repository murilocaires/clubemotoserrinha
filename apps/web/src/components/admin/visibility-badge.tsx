import type { AdminBikeModel } from "@clube/contracts";
import { panel } from "@/content/panel";

/** Está mesmo no site: marcado para aparecer e com alguma moto que não esteja inativa. */
export const isOnSite = ({ isActive, bikes }: AdminBikeModel): boolean =>
  isActive && bikes.some(({ status }) => status !== "INACTIVE");

export function VisibilityBadge({ model }: { model: AdminBikeModel }) {
  const onSite = isOnSite(model);
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-control px-2 py-1 font-medium text-xs ${onSite ? "bg-status-active-soft text-status-active" : "bg-status-ended-soft text-status-ended"}`}
    >
      {onSite ? panel.fleet.visible : panel.fleet.hidden}
    </span>
  );
}
