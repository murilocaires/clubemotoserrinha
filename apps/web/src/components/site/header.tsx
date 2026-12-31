import { ArrowUpRight, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { MobileMenu } from "@/components/site/mobile-menu";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";

const links = [
  { href: "/motos", label: site.menu.bikes },
  { href: "/#como-funciona", label: site.menu.howItWorks },
  { href: "/#duvidas", label: site.menu.faq },
];
const account = { href: "/app", label: site.menu.account };
const contact = { href: "#contato", label: site.menu.contact };

export function Header() {
  return (
    <header>
      <div className="bg-surface-strong text-text-on-strong-muted text-xs">
        <div className="wrap flex justify-between gap-4 py-2">
          <span className="flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-3.5" />
            {site.city}
          </span>
          <span className="text-right max-[22rem]:hidden">{site.slogan}</span>
        </div>
      </div>
      <div className="wrap relative flex h-20 items-center justify-between gap-6 lg:h-26">
        <Logo />
        <nav
          aria-label={site.menu.label}
          className="hidden gap-4 text-sm text-text-muted md:flex lg:gap-8"
        >
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="py-3 hover:text-text">
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href={account.href}
          className="flex items-center gap-2 py-3 text-sm hover:underline max-md:hidden lg:ml-auto"
        >
          <UserRound aria-hidden="true" className="size-4" />
          {account.label}
        </Link>
        <a href={contact.href} className={`max-lg:hidden ${buttonVariants.outline}`}>
          {contact.label}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
        <MobileMenu links={[account, ...links, contact]} />
      </div>
    </header>
  );
}
