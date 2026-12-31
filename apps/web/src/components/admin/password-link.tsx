"use client";

import {
  type CreatePasswordLink,
  createPasswordLinkSchema,
  passwordLinkSchema,
} from "@clube/contracts";
import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { createPasswordLink } from "@/lib/panel-client";
import { passwordLinkChat } from "@/lib/whatsapp";

const text = panel.passwordLink;

/**
 * Link de nova senha da conta ligada ao pedido ou, sem `bookingId`, da conta do e-mail digitado.
 * Dois toques de propósito: o navegador bloqueia abrir a conversa depois de esperar a api.
 */
export function PasswordLink({ bookingId }: { bookingId?: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [state, setState] = useState<{ chat?: string; error?: string }>({});
  const [emailError, setEmailError] = useState("");
  const [sending, setSending] = useState(false);
  const email = useRef<HTMLInputElement>(null);
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (state.chat) link.current?.focus();
  }, [state.chat]);

  async function create(target: CreatePasswordLink) {
    setSending(true);
    const result = await createPasswordLink(target);
    setSending(false);
    if (result.kind === "unauthenticated") return router.replace("/entrar");
    const body = result.kind === "done" ? result.body : null;
    const data = passwordLinkSchema.safeParse(body).data;
    if (data) return setState({ chat: passwordLinkChat(data, window.location.origin) });
    setState({ error: result.kind === "refused" ? result.message : text.failed });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setState({});
    const typed = email.current?.value;
    const target = createPasswordLinkSchema.safeParse(bookingId ? { bookingId } : { email: typed });
    setEmailError(target.success ? "" : text.emailError);
    if (target.success) return create(target.data);
    email.current?.focus();
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-3">
      {!bookingId && (
        <Field
          ref={email}
          name="email"
          type="email"
          label={text.email}
          autoComplete="off"
          autoCapitalize="none"
          required
          disabled={!hydrated}
          readOnly={sending}
          error={emailError}
          // O link pronto é da conta anterior.
          onChange={() => setState({})}
        />
      )}
      <div aria-live="polite">
        {state.chat && <p className="font-medium">{text.ready}</p>}
        {state.error && <p className="text-danger">{state.error}</p>}
      </div>
      {state.chat ? (
        <a
          ref={link}
          href={state.chat}
          target="_blank"
          rel="noreferrer"
          className={`w-full ${buttonVariants.secondary}`}
        >
          <MessageCircle aria-hidden="true" className="size-4.5" />
          {text.send}
        </a>
      ) : (
        <Button
          type="submit"
          variant="secondary"
          block
          disabled={!hydrated}
          pendingLabel={sending ? text.pending : undefined}
        >
          {text.action}
        </Button>
      )}
    </form>
  );
}
