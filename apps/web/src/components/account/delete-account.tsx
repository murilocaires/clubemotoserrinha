"use client";

import { deleteAccountSchema } from "@clube/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { account } from "@/content/account";
import { useFieldErrors } from "@/lib/form-fields";
import { useHydrated } from "@/lib/hydrated";
import { deleteAccount } from "@/lib/panel-client";
import { clearTab } from "@/lib/receipt-storage";

const text = account.remove;

export function DeleteAccount() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { errors, show, parse } = useFieldErrors();
  const [asking, setAsking] = useState(false);
  const [wentBack, setWentBack] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    setNotice("");
    const data = parse(form, deleteAccountSchema);
    if (!data) return;
    setSending(true);
    const result = await deleteAccount(data.password);
    if (result.kind === "done" || result.kind === "unauthenticated") {
      clearTab();
      router.replace(result.kind === "done" ? "/" : "/entrar");
      router.refresh();
      return;
    }
    setSending(false);
    if (result.kind === "refused" && result.fields.password) show(form, result.fields);
    else setNotice(result.kind === "failed" ? text.failed : result.message);
  }

  return (
    <div className="space-y-4 text-sm">
      <p className="text-text-muted leading-relaxed">
        {text.text}{" "}
        <Link href="/privacidade" className="underline underline-offset-3">
          {account.register.privacyLink}
        </Link>
      </p>
      {asking ? (
        <form method="post" noValidate onSubmit={submit} className="space-y-4">
          <p className="font-medium">{text.question}</p>
          <Field
            autoFocus
            name="password"
            type="password"
            label={text.password}
            autoComplete="current-password"
            required
            error={errors.password}
          />
          {notice && <Notice role="alert" tone="danger" title={notice} />}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" pendingLabel={sending ? text.pending : undefined}>
              {text.confirm}
            </Button>
            <Button
              variant="secondary"
              disabled={sending}
              onClick={() => {
                setNotice("");
                setWentBack(true);
                setAsking(false);
              }}
            >
              {text.back}
            </Button>
          </div>
        </form>
      ) : (
        <Button
          variant="secondary"
          autoFocus={wentBack}
          disabled={!hydrated}
          onClick={() => setAsking(true)}
        >
          {text.action}
        </Button>
      )}
    </div>
  );
}
