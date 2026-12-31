"use client";

import { LoadError } from "@/components/load-error";
import { bike } from "@/content/bike";

export default function ErrorPage() {
  return <LoadError text={bike.loadError} />;
}
