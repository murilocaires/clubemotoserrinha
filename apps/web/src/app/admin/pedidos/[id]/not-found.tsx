import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { panel } from "@/content/panel";

export default function NotFound() {
  return (
    <>
      <h1 className="mb-6 font-semibold text-[1.8125rem]">{panel.booking.notFound.title}</h1>
      <Link href="/admin/pedidos" className={buttonClass}>
        {panel.booking.notFound.back}
      </Link>
    </>
  );
}
