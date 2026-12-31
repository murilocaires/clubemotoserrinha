"use client";

import { passwordLinkSchema } from "@clube/contracts";
import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { createPasswordLink } from "@/lib/panel-client";
import { passwordLinkChat } from "@/lib/whatsapp";

const text = panel.booking;

/** Dois toques de propósito: o navegador bloqueia abrir a conversa depois de esperar a api. */
export function PasswordLink({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [state, setState] = useState<{ chat?: string; error?: string }>({});
  const [sending, setSending] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (state.chat) link.current?.focus();
  }, [state.chat]);

  async function create() {
    setSending(true);
    const result = await createPasswordLink(bookingId);
    setSending(false);
    if (result.kind === "unauthenticated") return router.replace("/entrar");
    const body = result.kind === "done" ? result.body : null;
    const data = passwordLinkSchema.safeParse(body).data;
    if (data) return setState({ chat: passwordLinkChat(data, window.location.origin) });
    setState({ error: result.kind === "refused" ? result.message : text.passwordLinkFailed });
  }

  return (
    <div className="mt-5 border-panel-border border-t pt-4">
      <p className="mb-3 text-text-muted">{text.hasAccount}</p>
      <div aria-live="polite">
        {state.chat && <p className="mb-3 font-medium">{text.passwordLinkReady}</p>}
        {state.error && <p className="mb-3 text-danger">{state.error}</p>}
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
          {text.passwordLinkSend}
        </a>
      ) : (
        <Button
          variant="secondary"
          block
          disabled={!hydrated}
          onClick={create}
          pendingLabel={sending ? text.passwordLinkPending : undefined}
        >
          {text.passwordLink}
        </Button>
      )}
    </div>
  );
}
