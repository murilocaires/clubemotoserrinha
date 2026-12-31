import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { home } from "@/content/home";

export default function NotFound() {
  return (
    <>
      <h1 className="mb-6 font-bold text-2xl">{home.notFound.title}</h1>
      <Link href="/" className={buttonClass}>
        {home.notFound.back}
      </Link>
    </>
  );
}
