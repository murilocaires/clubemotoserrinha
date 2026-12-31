"use client";

import { loginSchema, sessionUserSchema } from "@clube/contracts";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { account } from "@/content/account";
import { homeOf } from "@/lib/home-of";
import { useHydrated } from "@/lib/hydrated";
import { signIn } from "@/lib/panel-client";

const text = account.login;
type Errors = { email?: string | undefined; password?: string | undefined };

export function LoginForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const email = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);

  function showErrors(next: Errors) {
    setErrors(next);
    (next.email ? email : password).current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setNotice("");
    setErrors({});
    const parsed = loginSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      const issue = (field: string) =>
        parsed.error.issues.find(({ path }) => path[0] === field)?.message;
      showErrors({ email: issue("email"), password: issue("password") });
      return;
    }

    setSending(true);
    const result = await signIn(parsed.data);
    if (result.kind === "done") {
      const role = sessionUserSchema.safeParse(result.body).data?.role ?? "CUSTOMER";
      router.replace(homeOf(role));
      router.refresh();
      return;
    }
    setSending(false);
    setNotice(result.kind === "failed" ? text.failed : result.message);
    if (result.kind === "unauthenticated" && password.current) {
      password.current.value = "";
      password.current.focus();
    }
  }

  return (
    // `post` impede que a senha caia na URL se o envio acontecer sem JavaScript.
    <form method="post" noValidate onSubmit={submit} className="mt-6 space-y-4">
      <Field
        ref={email}
        name="email"
        type="email"
        label={text.email}
        autoComplete="username"
        autoCapitalize="none"
        required
        disabled={!hydrated}
        error={errors.email}
      />
      <Field
        ref={password}
        name="password"
        type="password"
        label={text.password}
        autoComplete="current-password"
        required
        disabled={!hydrated}
        error={errors.password}
      />
      {notice && <Notice role="alert" tone="danger" title={notice} />}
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
