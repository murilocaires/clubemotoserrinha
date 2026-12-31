"use client";

import { MIN_PASSWORD_LENGTH, resetPasswordSchema, type UserRole } from "@clube/contracts";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { account } from "@/content/account";
import { useFieldErrors } from "@/lib/form-fields";
import { useHydrated } from "@/lib/hydrated";
import { resetPassword } from "@/lib/panel-client";

const text = account.reset;

export function ResetForm({ userRole }: { userRole: UserRole }) {
  const hydrated = useHydrated();
  const { errors, show, parse } = useFieldErrors();
  const [notice, setNotice] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state === "done") done.current?.focus();
  }, [state]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state !== "idle") return;
    const form = event.currentTarget;
    setNotice("");
    const data = parse(form, resetPasswordSchema.pick({ password: true }));
    if (!data) return;
    // Depois do `#`: o código do link nunca chega ao servidor da página nem ao histórico dele.
    const token = window.location.hash.slice(1);
    if (!token) return setNotice(text.noToken);

    setState("sending");
    const result = await resetPassword({ token, ...data });
    if (result.kind === "done") return setState("done");
    setState("idle");
    if (result.kind === "refused" && result.fields.password) show(form, result.fields);
    else setNotice(result.kind === "failed" ? text.failed : result.message);
  }

  if (state === "done") {
    return (
      <div ref={done} tabIndex={-1} className="mt-6 space-y-5 focus:outline-none">
        <Notice role="status" tone="success" title={text.done} />
        <Link href="/entrar" className={`w-full ${buttonClass}`}>
          {text.login}
        </Link>
      </div>
    );
  }
  return (
    <form method="post" noValidate onSubmit={submit} className="mt-6 space-y-4">
      <Field
        name="password"
        type="password"
        label={text.password}
        help={account.register.passwordHelp(MIN_PASSWORD_LENGTH[userRole])}
        autoComplete="new-password"
        required
        disabled={!hydrated}
        error={errors.password}
      />
      {notice && <Notice role="alert" tone="danger" title={notice} />}
      <Button
        type="submit"
        block
        disabled={!hydrated}
        pendingLabel={state === "sending" ? text.pending : undefined}
      >
        {text.action}
      </Button>
    </form>
  );
}
