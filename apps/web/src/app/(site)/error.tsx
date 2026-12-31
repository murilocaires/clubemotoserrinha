"use client";

import { LoadError } from "@/components/load-error";
import { home } from "@/content/home";

export default function ErrorPage() {
  return <LoadError text={home.error} />;
}
