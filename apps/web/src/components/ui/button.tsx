import type { ComponentProps } from "react";

export const buttonClass =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg bg-action px-5 py-3 font-semibold text-action-text hover:brightness-95";

export function Button(props: Omit<ComponentProps<"button">, "className">) {
  return <button type="button" {...props} className={buttonClass} />;
}
