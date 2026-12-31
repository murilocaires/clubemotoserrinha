"use client";

import { type AdminBikeModel, saveBikeModelSchema } from "@clube/contracts";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { centsToInput, parseReais } from "@/lib/money";
import { createdId, createModel, updateModel } from "@/lib/panel-client";

const text = panel.model;
const FIELDS = [
  "name",
  "category",
  "tagline",
  "dailyCents",
  "weeklyCents",
  "monthlyCents",
] as const;
type FieldName = (typeof FIELDS)[number];
type Errors = Partial<Record<FieldName, string>>;

/** Lê o formulário. Preço que não dá para entender vira erro no campo, nunca um palpite. */
function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  const read = (name: FieldName) => String(data.get(name) ?? "");
  const errors: Errors = {};
  const price = (name: FieldName): number | null => {
    if (read(name).trim() === "" && name !== "dailyCents") return null;
    const cents = parseReais(read(name));
    if (cents === null) errors[name] = text.priceError;
    return cents;
  };
  const input = {
    name: read("name"),
    category: read("category"),
    tagline: read("tagline"),
    dailyCents: price("dailyCents") ?? 0,
    weeklyCents: price("weeklyCents"),
    monthlyCents: price("monthlyCents"),
  };
  for (const { path, message } of saveBikeModelSchema.safeParse(input).error?.issues ?? []) {
    const field = FIELDS.find((name) => name === path[0]);
    if (field) errors[field] ??= message;
  }
  return { input, errors };
}

/** Sem `model`, cadastra e segue para a página dele. */
export function ModelForm({ model }: { model?: AdminBikeModel }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const [errors, setErrors] = useState<Errors>({});
  const [leaving, setLeaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function showErrors(next: Errors) {
    setErrors(next);
    const first = FIELDS.find((name) => next[name]);
    const input = first && form.current?.elements.namedItem(first);
    if (input instanceof HTMLElement) input.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || leaving) return;
    setOutcome(null);
    const { input, errors: found } = readForm(event.currentTarget);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    const result = await save(
      () => (model ? updateModel(model.id, input) : createModel(input)),
      text.saved,
    );
    if (result?.kind === "refused") showErrors(result.fields);
    const id = result?.kind === "done" && !model && createdId(result.body);
    if (id) {
      setLeaving(true);
      router.push(`/admin/frota/${id}`);
    }
  }

  const field = (name: FieldName, label: string, value: string | null = "") => ({
    name,
    label,
    defaultValue: value ?? "",
    error: errors[name],
    disabled: !hydrated,
  });
  const price = { inputMode: "decimal", autoComplete: "off" } as const;

  return (
    <form ref={form} method="post" noValidate onSubmit={submit} className="space-y-4">
      <Field {...field("name", text.name, model?.name)} help={text.nameHelp} required />
      <div className="grid gap-4 md:grid-cols-2">
        <Field {...field("category", text.category, model?.category)} help={text.categoryHelp} />
        <Field {...field("tagline", text.tagline, model?.tagline)} />
      </div>
      <div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field
            {...field("dailyCents", text.daily, centsToInput(model?.dailyCents ?? null))}
            {...price}
            required
          />
          <Field
            {...field("weeklyCents", text.weekly, centsToInput(model?.weeklyCents ?? null))}
            {...price}
          />
          <Field
            {...field("monthlyCents", text.monthly, centsToInput(model?.monthlyCents ?? null))}
            {...price}
          />
        </div>
        <p className="mt-2 text-text-muted text-xs">{text.pricesHelp}</p>
      </div>
      <OutcomeMessage outcome={outcome} />
      <Button
        type="submit"
        disabled={!hydrated}
        pendingLabel={busy || leaving ? text.saving : undefined}
      >
        {model ? text.save : text.create}
      </Button>
    </form>
  );
}
