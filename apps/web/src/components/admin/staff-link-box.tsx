"use client";

import type { StaffLink } from "@clube/contracts";
import { Copy, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { panel } from "@/content/panel";
import { staffLinkChat, staffLinkUrl } from "@/lib/whatsapp";

const text = panel.staff;

/** Link pronto para enviar. Só existe nesta tela: sair dela exige gerar outro. */
export function StaffLinkBox({ link: { name, token } }: { link: StaffLink }) {
  const [isCopied, setIsCopied] = useState(false);
  const url = staffLinkUrl(token, window.location.origin);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
    } catch {}
  }

  return (
    <div className="my-3 rounded-control bg-surface-soft p-4">
      <p className="font-medium">{text.linkReady(name)}</p>
      <p className="wrap-anywhere mt-2 select-all text-text-muted text-xs">{url}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <a
          href={staffLinkChat(name, url)}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants.secondary}
        >
          <MessageCircle aria-hidden="true" className="size-4.5" />
          {text.sendLink}
        </a>
        <Button variant="secondary" onClick={copy}>
          <Copy aria-hidden="true" className="size-4.5" />
          <span aria-live="polite">{isCopied ? text.copied : text.copyLink}</span>
        </Button>
      </div>
    </div>
  );
}
