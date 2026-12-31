"use client";

import type { SessionUser } from "@clube/contracts";
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  History,
  IdCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Motorbike,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/site/logo";
import { panel } from "@/content/panel";
import { signOut } from "@/lib/panel-client";
import { clearTab } from "@/lib/receipt-storage";

const text = panel.menu;
const links = [
  { href: "/admin", label: text.overview, Icon: LayoutDashboard },
  { href: "/admin/pedidos", label: text.bookings, Icon: ClipboardList },
  { href: "/admin/agenda", label: text.agenda, Icon: CalendarDays },
  { href: "/admin/clientes", label: text.customers, Icon: Users },
] as const;
const adminLinks = [
  { href: "/admin/frota", label: text.fleet, Icon: Motorbike },
  { href: "/admin/equipe", label: text.staff, Icon: IdCard },
  { href: "/admin/historico", label: text.audit, Icon: History },
] as const;

const footerLink =
  "flex min-h-11 w-full cursor-pointer items-center gap-2 text-text-on-strong-muted text-xs hover:underline";

/** Conteúdo do menu verde, igual na lateral e na gaveta do celular. */
export function AdminMenu({ user, pendingCount }: { user: SessionUser; pendingCount: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [exit, setExit] = useState<"idle" | "sending" | "failed">("idle");

  const visible = user.role === "ADMIN" ? [...links, ...adminLinks] : links;

  const isCurrent = (href: string) =>
    href === "/admin" ? pathname === href : pathname.startsWith(href);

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
    <div className="flex min-h-full flex-col px-4.5 py-9 text-menu-text [&_:focus-visible]:outline-action">
      <div className="px-2.5">
        <Logo onStrong />
        <p className="eyebrow mt-8 mb-4 text-menu-label">{text.section}</p>
      </div>
      <nav aria-label={text.label}>
        <ul className="space-y-1">
          {visible.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent(href) ? "page" : undefined}
                className="flex min-h-12 items-center gap-3.5 rounded-control px-4 text-sm hover:bg-menu-hover aria-[current=page]:bg-menu-active aria-[current=page]:text-menu-text-active"
              >
                <Icon aria-hidden="true" className="size-4.5 shrink-0" />
                {label}
                {href === "/admin/pedidos" && pendingCount > 0 && (
                  <span className="ml-auto rounded-control bg-action px-1.5 font-bold text-action-text text-xs leading-5">
                    <span aria-hidden="true">{pendingCount}</span>
                    <span className="sr-only">{text.waiting(pendingCount)}</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto px-2.5 pt-8">
        <Link href="/" className={footerLink}>
          {text.site}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
        <Link href="/admin/senha" className={footerLink}>
          {text.account}
          <KeyRound aria-hidden="true" className="size-3.5" />
        </Link>
        <button type="button" onClick={leave} className={footerLink}>
          {exit === "sending" ? text.signingOut : text.signOut}
          <LogOut aria-hidden="true" className="size-3.5" />
        </button>
        {exit === "failed" && (
          <p role="alert" className="text-xs">
            {text.signOutFailed}
          </p>
        )}
        <div className="mt-3 flex items-center gap-3 border-menu-border border-t pt-5">
          <span
            aria-hidden="true"
            className="grid size-8.5 shrink-0 place-items-center rounded-full bg-menu-active text-menu-text-active text-sm uppercase"
          >
            {user.name.charAt(0)}
          </span>
          <span className="min-w-0 text-xs">
            <strong className="block truncate">{user.name}</strong>
            <span className="block truncate text-menu-label">{user.email}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/** Gaveta no celular. O `dialog` nativo cuida do foco preso, do Esc e do fundo. */
export function MobileAdminMenu({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  // Ao girar o tablet a gaveta some da tela; aberta, ela ainda travaria a página inteira.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => dialog.current?.close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={text.open}
        onClick={() => dialog.current?.showModal()}
        className="-ml-2.5 grid size-11 cursor-pointer place-items-center"
      >
        <Menu aria-hidden="true" className="size-6" />
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: no teclado, Esc já fecha o diálogo. */}
      <dialog
        ref={dialog}
        aria-label={text.label}
        onClick={(event) => {
          const { target } = event;
          const leaves = target instanceof Element && target.closest("a");
          if (target === event.currentTarget || leaves) dialog.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-surface-strong backdrop:bg-text/50"
      >
        <div className="relative min-h-full">
          <button
            type="button"
            aria-label={text.close}
            onClick={() => dialog.current?.close()}
            className="absolute top-4 right-3 grid size-11 cursor-pointer place-items-center text-menu-text focus-visible:outline-action"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
          <div className="[&>div]:min-h-dvh">{children}</div>
        </div>
      </dialog>
    </div>
  );
}
