"use client";

import { LoadError } from "@/components/load-error";
import { panel } from "@/content/panel";

export default function ErrorPage() {
  return <LoadError text={panel.loadError} />;
}
