import { todayInBahia } from "@clube/contracts";
import { ArrowUpRight, Camera, MapPin } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { home } from "@/content/home";
import { site } from "@/content/site";

const text = site.footer;
const linkClass = "flex min-h-11 w-max max-w-full items-center gap-2 hover:underline";

export function Footer() {
  return (
    <footer id="contato" className="bg-surface-soft pt-12 text-sm">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-9 pb-11 md:grid-cols-[1fr_1.2fr_0.7fr] lg:gap-15">
        <div className="max-md:col-span-2">
          <Logo />
          <p className="mt-5 text-text-muted leading-relaxed">
            {text.motto[0]}
            <br />
            {text.motto[1]}
          </p>
        </div>
        <div>
          <h2 className="font-bold tracking-normal">{text.find}</h2>
          <p className="mt-5 flex items-center gap-2 text-text-muted">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {site.city}
          </p>
          <p className="mt-2 text-text-muted">{text.address}</p>
          <a
            href={site.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className={`mt-1 ${linkClass}`}
          >
            <Camera aria-hidden="true" className="size-4 shrink-0" />
            {text.instagram}
            <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 max-md:hidden" />
          </a>
        </div>
        <div>
          <h2 className="font-bold tracking-normal">{text.ride}</h2>
          <Link href="/motos" className={`mt-2 ${linkClass}`}>
            {text.bikes}
          </Link>
          <Link href="/#como-funciona" className={linkClass}>
            {text.howItWorks}
          </Link>
        </div>
      </div>
      <div className="wrap">
        <div className="flex flex-col justify-between gap-2 border-border border-t py-5 text-text-muted text-xs md:flex-row">
          <span>
            © {todayInBahia().slice(0, 4)} {home.brand}
          </span>
          <span>{text.demo}</span>
          <Link href="/privacidade" className="hover:underline max-md:py-3">
            {text.privacy}
          </Link>
          <Link href="/admin" className="hover:underline max-md:py-3">
            {text.admin}
          </Link>
        </div>
      </div>
    </footer>
  );
}
