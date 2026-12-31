import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

type PanelBoxProps = { title: string; action?: ReactNode; children: ReactNode };

/** Bloco branco com título em cima, como no resto do painel. */
export function PanelBox({ title, action, children }: PanelBoxProps) {
  return (
    <section>
      <div className="mb-1.5 flex min-h-11 items-center justify-between gap-5">
        <h2 className="font-semibold text-lg tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export const boxClass = "overflow-hidden rounded-card border border-panel-border bg-surface";

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className={`flex flex-col items-center gap-3 px-6 py-13 text-center ${boxClass}`}>
      <Inbox aria-hidden="true" className="size-7.5 text-accent" />
      <p className="font-medium">{title}</p>
      <p className="text-sm text-text-muted">{text}</p>
    </div>
  );
}
