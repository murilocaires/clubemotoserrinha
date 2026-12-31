"use client";

import { MIN_PASSWORD_LENGTH, registerSchema } from "@clube/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { account } from "@/content/account";
import { useFieldErrors } from "@/lib/form-fields";
import { useHydrated } from "@/lib/hydrated";
import { register } from "@/lib/panel-client";

const text = account.register;

export function RegisterForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { errors, show, parse } = useFieldErrors();
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    setNotice("");
    const data = parse(form, registerSchema);
    if (!data) return;

    setSending(true);
    const result = await register(data);
    if (result.kind === "done") {
      router.replace("/app");
      router.refresh();
      return;
    }
    setSending(false);
    if (result.kind === "refused" && Object.keys(result.fields).length > 0) {
      show(form, result.fields);
    } else {
      setNotice(result.kind === "failed" ? text.failed : result.message);
    }
  }

  const common = { required: true, disabled: !hydrated };
  return (
    <form method="post" noValidate onSubmit={submit} className="mt-6 space-y-4">
      <Field
        {...common}
        name="name"
        label={text.name}
        autoComplete="name"
        autoCapitalize="words"
        error={errors.name}
      />
      <Field
        {...common}
        name="phone"
        type="tel"
        label={text.phone}
        help={text.phoneHelp}
        autoComplete="tel"
        error={errors.phone}
      />
      <Field
        {...common}
        name="email"
        type="email"
        label={text.email}
        autoComplete="username"
        autoCapitalize="none"
        error={errors.email}
      />
      <Field
        {...common}
        name="password"
        type="password"
        label={text.password}
        help={text.passwordHelp(MIN_PASSWORD_LENGTH.CUSTOMER)}
        autoComplete="new-password"
        error={errors.password}
      />
      {notice && <Notice role="alert" tone="danger" title={notice} />}
      <p className="text-text-muted text-xs leading-relaxed">
        {text.privacy}{" "}
        <Link href="/privacidade" target="_blank" className="underline underline-offset-3">
          {text.privacyLink}
        </Link>
      </p>
      <Button
        type="submit"
        block
        disabled={!hydrated}
        pendingLabel={sending ? text.pending : undefined}
      >
        {text.action}
      </Button>
    </form>
  );
}
