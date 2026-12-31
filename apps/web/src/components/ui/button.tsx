import type { ComponentProps, MouseEvent } from "react";

const base =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-4 rounded-control border px-6 py-3 text-center font-bold text-sm transition-colors duration-150 disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-soft disabled:text-text-muted aria-disabled:cursor-progress";

/** Também para link com aparência de botão. Uma só `primary` por tela. */
export const buttonVariants = {
  primary: `${base} border-transparent bg-action text-action-text enabled:hover:bg-action-hover [a&]:hover:bg-action-hover`,
  secondary: `${base} border-border-control bg-surface text-text enabled:hover:bg-surface-soft [a&]:hover:bg-surface-soft`,
  outline: `${base} border-surface-strong bg-surface text-text [a&]:hover:bg-surface-soft`,
} as const;

export const buttonClass = buttonVariants.primary;

type ButtonProps = Omit<ComponentProps<"button">, "className"> & {
  variant?: keyof typeof buttonVariants;
  /** Ocupa a largura toda. */
  block?: boolean;
  /** Texto durante o envio. Enquanto existir, o botão mantém o foco e ignora toques. */
  pendingLabel?: string | undefined;
};

export function Button({
  variant = "primary",
  block = false,
  pendingLabel,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const pending = pendingLabel !== undefined;

  // `disabled` tiraria o foco de quem usa teclado; por isso só o toque é ignorado.
  const ignoreClick = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault();

  return (
    <button
      type="button"
      {...props}
      onClick={pending ? ignoreClick : onClick}
      aria-disabled={pending || undefined}
      className={`${buttonVariants[variant]} ${block ? "w-full" : ""}`}
    >
      {pending && (
        <span
          aria-hidden="true"
          className="size-4 shrink-0 motion-safe:animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {pendingLabel ?? children}
    </button>
  );
}
