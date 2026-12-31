import { useState } from "react";
import type { z } from "zod";

type Messages = Record<string, string | undefined>;

/** Mensagem por campo, e o foco no primeiro campo com problema, na ordem da tela. */
export function useFieldErrors() {
  const [errors, setErrors] = useState<Messages>({});

  function show(form: HTMLFormElement, found: Messages) {
    setErrors(found);
    for (const field of form.elements) {
      if (field instanceof HTMLInputElement && found[field.name]) return field.focus();
    }
  }

  /** Dados conferidos pelo contrato, ou `null` depois de apontar o que falta. */
  function parse<T>(form: HTMLFormElement, schema: z.ZodType<T>): T | null {
    setErrors({});
    const parsed = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (parsed.success) return parsed.data;
    const found: Messages = {};
    for (const { path, message } of parsed.error.issues) found[String(path[0])] ??= message;
    show(form, found);
    return null;
  }

  return { errors, show, parse };
}
