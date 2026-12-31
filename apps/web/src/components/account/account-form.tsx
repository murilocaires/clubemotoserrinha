"use client";

import { type Account, updateAccountSchema } from "@clube/contracts";
import { type FormEvent, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { account as content } from "@/content/account";
import { useFieldErrors } from "@/lib/form-fields";
import { formatPhone } from "@/lib/format";
import { useHydrated } from "@/lib/hydrated";
import { updateAccount } from "@/lib/panel-client";

const text = content.data;

export function AccountForm({ account }: { account: Account }) {
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const { errors, show, parse } = useFieldErrors();
  const [phone, setPhone] = useState(formatPhone(account.phone));
  const phoneChanged = phone !== formatPhone(account.phone);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setOutcome(null);
    const data = parse(form, updateAccountSchema);
    if (!data) return;
    const result = await save(() => updateAccount(data), text.saved, text.failed);
    if (result?.kind === "refused") show(form, result.fields);
    if (result?.kind === "done") setPhone(formatPhone(data.phone));
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-4">
      <Field
        name="name"
        label={text.name}
        defaultValue={account.name}
        autoComplete="name"
        autoCapitalize="words"
        required
        disabled={!hydrated}
        error={errors.name}
      />
      <Field
        name="phone"
        type="tel"
        label={text.phone}
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        autoComplete="tel"
        required
        disabled={!hydrated}
        error={errors.phone}
      />
      {phoneChanged && (
        <Field
          name="password"
          type="password"
          label={text.phonePassword}
          autoComplete="current-password"
          required
          error={errors.password}
        />
      )}
      <Field label={text.email} value={account.email} help={text.emailHelp} readOnly />
      <OutcomeMessage outcome={outcome} />
      <Button type="submit" disabled={!hydrated} pendingLabel={busy ? text.saving : undefined}>
        {text.save}
      </Button>
    </form>
  );
}
