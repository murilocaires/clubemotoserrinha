"use client";

import {
  type ChangePassword,
  changePasswordSchema,
  MIN_PASSWORD_LENGTH,
  type UserRole,
} from "@clube/contracts";
import { type FormEvent, useRef, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { changePassword } from "@/lib/panel-client";

const text = panel.account;
type Errors = Partial<Record<keyof ChangePassword, string | undefined>>;

export function PasswordForm({ userRole }: { userRole: UserRole }) {
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const [errors, setErrors] = useState<Errors>({});
  const current = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLInputElement>(null);

  function showErrors(found: Errors) {
    setErrors(found);
    if (found.currentPassword) current.current?.focus();
    else if (found.newPassword) next.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setOutcome(null);
    const form = event.currentTarget;
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      const issue = (field: keyof ChangePassword) =>
        parsed.error.issues.find(({ path }) => path[0] === field)?.message;
      showErrors({
        currentPassword: issue("currentPassword"),
        newPassword: issue("newPassword"),
      });
      return;
    }
    setErrors({});
    const result = await save(() => changePassword(parsed.data), text.saved);
    if (result?.kind === "done") form.reset();
    if (result?.kind === "refused") showErrors(result.fields);
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-4">
      <Field
        ref={current}
        type="password"
        name="currentPassword"
        label={text.current}
        autoComplete="current-password"
        required
        disabled={!hydrated}
        error={errors.currentPassword}
      />
      <Field
        ref={next}
        type="password"
        name="newPassword"
        label={text.next}
        help={text.nextHelp(MIN_PASSWORD_LENGTH[userRole])}
        autoComplete="new-password"
        required
        disabled={!hydrated}
        error={errors.newPassword}
      />
      <OutcomeMessage outcome={outcome} />
      <Button type="submit" disabled={!hydrated} pendingLabel={busy ? text.saving : undefined}>
        {text.action}
      </Button>
    </form>
  );
}
