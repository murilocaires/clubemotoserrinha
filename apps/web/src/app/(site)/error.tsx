"use client";

import { LoadError } from "@/components/load-error";
import { catalog } from "@/content/catalog";

export default function ErrorPage() {
  return <LoadError text={catalog.error} />;
}
