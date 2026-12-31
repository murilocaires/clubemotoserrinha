import type { ReactNode } from "react";

const tones = {
  info: "border-text-muted bg-surface-soft",
  success: "border-success bg-success-soft",
  warning: "border-warning bg-warning-soft",
  danger: "border-danger bg-danger-soft",
} as const;

type NoticeProps = {
  tone?: keyof typeof tones;
  title: string;
  children?: ReactNode;
  /** Botão ou link que resolve o aviso. */
  action?: ReactNode;
  /** Use `alert` só se o aviso surge fora de uma região `aria-live`. */
  role?: "alert" | "status";
};

export function Notice({ tone = "info", title, children, action, role }: NoticeProps) {
  return (
    <div role={role} className={`rounded-control border-l-4 p-4 ${tones[tone]}`}>
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
