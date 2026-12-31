"use client";

import { type AdminBikeModel, MAX_PHOTO_BYTES, PHOTO_TYPES } from "@clube/contracts";
import { type ChangeEvent, useRef } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { sendPhoto } from "@/lib/panel-client";
import { ModelPhoto } from "./model-photo";

const text = panel.model;
const isAccepted = ({ type, size }: File) =>
  PHOTO_TYPES.some((accepted) => accepted === type) && size <= MAX_PHOTO_BYTES;

export function PhotoEditor({ model }: { model: AdminBikeModel }) {
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const input = useRef<HTMLInputElement>(null);

  async function choose({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0];
    if (!file) return;
    if (isAccepted(file)) await save(() => sendPhoto(model.id, file), text.photoSaved);
    else setOutcome({ tone: "danger", message: text.photoInvalid });
    // Sem limpar, escolher de novo o mesmo arquivo não dispara nada.
    target.value = "";
  }

  return (
    <div className="space-y-4">
      <div className="h-52 overflow-hidden rounded-control">
        <ModelPhoto src={model.imageUrl} alt={model.name} />
      </div>
      <p className="text-text-muted text-xs">{text.photoHelp}</p>
      <OutcomeMessage outcome={outcome} />
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join()}
        onChange={choose}
        aria-label={text.photo}
        className="hidden"
      />
      <Button
        variant="secondary"
        disabled={!hydrated}
        onClick={() => input.current?.click()}
        pendingLabel={busy ? text.sendingPhoto : undefined}
      >
        {model.imageUrl ? text.changePhoto : text.choosePhoto}
      </Button>
    </div>
  );
}
