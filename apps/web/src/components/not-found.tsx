import Link from "next/link";
import { PageSection } from "@/components/page-section";
import { buttonClass } from "@/components/ui/button";

type NotFoundMessageProps = { text: { title: string; message?: string; back: string } };

export function NotFoundMessage({ text }: NotFoundMessageProps) {
  return (
    <PageSection>
      <h1 className="font-bold text-3xl">{text.title}</h1>
      {text.message && <p className="mt-2 text-text-muted">{text.message}</p>}
      <Link href="/motos" className={`mt-6 ${buttonClass}`}>
        {text.back}
      </Link>
    </PageSection>
  );
}
