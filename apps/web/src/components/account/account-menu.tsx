"use client";

import { ClipboardList, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { account } from "@/content/account";
import { signOut } from "@/lib/panel-client";
import { clearTab } from "@/lib/receipt-storage";

const text = account.menu;
const links = [
  { href: "/app", label: text.bookings, Icon: ClipboardList },
  { href: "/app/dados", label: text.data, Icon: UserRound },
] as const;
const itemClass =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-panel-border bg-surface px-3.5 text-sm hover:bg-action-soft aria-[current=page]:border-surface-strong aria-[current=page]:bg-surface-strong aria-[current=page]:text-text-on-strong";

export function AccountMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const [exit, setExit] = useState<"idle" | "sending" | "failed">("idle");
  // O detalhe da reserva faz parte de "Minhas reservas".
  const current = pathname.startsWith("/app/dados") ? "/app/dados" : "/app";

  async function leave() {
    if (exit === "sending") return;
    setExit("sending");
    const result = await signOut();
    if (result.kind !== "done") return setExit("failed");
    clearTab();
    router.replace("/entrar");
    router.refresh();
  }

  return (
    <nav aria-label={text.label}>
      <ul className="flex flex-wrap gap-2">
        {links.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === current ? "page" : undefined}
              className={itemClass}
            >
              <Icon aria-hidden="true" className="size-4 max-[24rem]:hidden" />
              {label}
            </Link>
          </li>
        ))}
        <li className="md:ml-auto">
          <button type="button" onClick={leave} className={itemClass}>
            {exit === "sending" ? text.signingOut : text.signOut}
            <LogOut aria-hidden="true" className="size-4 max-[24rem]:hidden" />
          </button>
        </li>
      </ul>
      {exit === "failed" && (
        <p role="alert" className="mt-2 text-danger text-sm">
          {text.signOutFailed}
        </p>
      )}
    </nav>
  );
}
