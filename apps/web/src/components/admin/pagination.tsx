import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { panel } from "@/content/panel";

const text = panel.pagination;

/** Página pedida na URL, dentro do que a api aceita. */
export const readPage = (value: string | string[] | undefined): number =>
  Math.min(Math.max(Math.trunc(Number(value)) || 1, 1), 10_000);

type PaginationProps = { page: number; pages: number; urlFor: (page: number) => string };

export function Pagination({ page, pages, urlFor }: PaginationProps) {
  if (page <= pages && pages <= 1) return null;
  return (
    <nav
      aria-label={text.label}
      className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm"
    >
      {page > 1 && (
        <Link
          href={urlFor(Math.min(page - 1, pages))}
          className={`justify-self-start ${buttonVariants.secondary}`}
        >
          {text.previous}
        </Link>
      )}
      <span className="col-start-2 text-text-muted">{text.page(page, pages)}</span>
      {page < pages && (
        <Link href={urlFor(page + 1)} className={`justify-self-end ${buttonVariants.secondary}`}>
          {text.next}
        </Link>
      )}
    </nav>
  );
}
