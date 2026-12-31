"use client";

import type { AdminBikeModel } from "@clube/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { deleteModel, setVisibility } from "@/lib/panel-client";
import { isOnSite } from "./visibility-badge";

const text = panel.model;

/** Colocar e tirar do site, e excluir o que nunca foi usado. */
export function SiteEditor({ model }: { model: AdminBikeModel }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { busy, outcome, save } = useSave();
  const [asking, setAsking] = useState(false);
  /** Quem fechou a pergunta em "Voltar" continua no botão de onde saiu. */
  const [wentBack, setWentBack] = useState(false);
  const { id, isActive } = model;
  const pendingLabel = busy ? text.saving : undefined;

  async function remove() {
    const result = await save(() => deleteModel(id), "");
    if (result?.kind === "done") return router.replace("/admin/frota");
    setWentBack(false);
    setAsking(false);
  }

  return (
    <div className="space-y-4">
      <p>{isOnSite(model) ? text.isVisible : text.isHidden}</p>
      {isActive && !isOnSite(model) && <p className="text-text-muted">{text.needsBike}</p>}
      <OutcomeMessage outcome={outcome?.message ? outcome : null} takeFocus />
      {asking ? (
        <>
          <p className="font-medium">{text.removeQuestion}</p>
          <div className="flex flex-wrap gap-3">
            <Button autoFocus onClick={remove} pendingLabel={pendingLabel}>
              {text.remove}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setWentBack(true);
                setAsking(false);
              }}
              disabled={busy}
            >
              {panel.actions.back}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button
            variant={isActive ? "secondary" : "primary"}
            disabled={!hydrated}
            pendingLabel={pendingLabel}
            onClick={() =>
              save(() => setVisibility(id, !isActive), isActive ? text.unpublished : text.published)
            }
          >
            {isActive ? text.unpublish : text.publish}
          </Button>
          {!model.hasBookings && (
            <Button
              variant="secondary"
              autoFocus={wentBack}
              disabled={!hydrated || busy}
              onClick={() => setAsking(true)}
            >
              {text.remove}
            </Button>
          )}
        </div>
      )}
      {model.hasBookings && <p className="text-text-muted text-xs">{text.hasBookings}</p>}
    </div>
  );
}
