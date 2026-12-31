"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { site } from "@/content/site";

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const Icon = open ? X : Menu;

  return (
    <nav
      aria-label={site.menu.label}
      className="md:hidden"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={open ? site.menu.close : site.menu.open}
        onClick={() => setOpen(!open)}
        className="-mr-2.5 grid size-11 cursor-pointer place-items-center text-surface-strong"
      >
        <Icon aria-hidden="true" className="size-6" />
      </button>
      {open && (
        <ul className="absolute top-18 right-4.5 z-10 min-w-56 rounded-card border border-border bg-surface p-3 shadow-panel">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                className="block rounded-control px-3 py-3 hover:bg-surface-soft"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
