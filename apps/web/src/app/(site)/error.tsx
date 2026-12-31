"use client";

import { Button } from "@/components/ui/button";
import { home } from "@/content/home";

export default function ErrorPage() {
  return (
    <div role="alert">
      <h1 className="font-bold text-2xl">{home.error.title}</h1>
      <p className="mt-2 mb-6 text-text-muted">{home.error.message}</p>
      <Button onClick={() => window.location.reload()}>{home.error.retry}</Button>
    </div>
  );
}
