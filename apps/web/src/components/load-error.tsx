"use client";

import { PageSection } from "@/components/page-section";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

type LoadErrorProps = { text: { title: string; message: string; retry: string } };

export function LoadError({ text }: LoadErrorProps) {
  return (
    <PageSection>
      <div role="alert">
        <h1 className="mb-4 font-bold text-2xl">{text.title}</h1>
        <Notice
          tone="danger"
          title={text.message}
          action={
            <Button variant="secondary" onClick={() => window.location.reload()}>
              {text.retry}
            </Button>
          }
        />
      </div>
    </PageSection>
  );
}
