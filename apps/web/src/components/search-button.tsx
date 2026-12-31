"use client";

import { ArrowUpRight } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { catalog } from "@/content/catalog";

export function SearchButton({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" block pendingLabel={pending ? catalog.search.pending : undefined}>
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4.5" />
    </Button>
  );
}
