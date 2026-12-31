import type { AdminBikeModel } from "@clube/contracts";
import Link from "next/link";
import { boxClass } from "@/components/common/panel-box";
import { buttonVariants } from "@/components/ui/button";
import { RateList } from "@/components/ui/rate-list";
import { panel } from "@/content/panel";
import { visibleRates } from "@/lib/rates";
import { ModelPhoto } from "./model-photo";
import { VisibilityBadge } from "./visibility-badge";

const text = panel.fleet;

export function FleetCard({ model }: { model: AdminBikeModel }) {
  const maintenance = model.bikes.filter(({ status }) => status === "MAINTENANCE").length;
  const working = model.bikes.filter(({ status }) => status !== "INACTIVE").length;

  return (
    <article className={`flex h-full flex-col ${boxClass}`}>
      <div className="relative h-49">
        <ModelPhoto src={model.imageUrl} alt="" />
        <span className="absolute top-4 left-4">
          <VisibilityBadge model={model} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="wrap-anywhere font-bold text-lg tracking-tight">{model.name}</h2>
        <p className="mt-2 mb-4 text-text-muted text-xs">
          {working === 0 ? text.noBikes : text.count(working)}
          {maintenance > 0 && ` · ${text.maintenance(maintenance)}`}
        </p>
        <RateList rates={visibleRates(model)} />
        <Link
          href={`/admin/frota/${model.id}`}
          className={`mt-auto ${buttonVariants.secondary}`}
          aria-label={`${text.edit} ${model.name}`}
        >
          {text.edit}
        </Link>
      </div>
    </article>
  );
}
