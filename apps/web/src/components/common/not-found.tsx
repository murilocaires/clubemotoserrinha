import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

type NotFoundProps = { text: { title: string; back: string }; href: string };

export function PanelNotFound({ text, href }: NotFoundProps) {
  return (
    <>
      <h1 className="mb-6 font-semibold text-[1.8125rem]">{text.title}</h1>
      <Link href={href} className={buttonClass}>
        {text.back}
      </Link>
    </>
  );
}
