import { z } from "zod";

/** Mensagens padrão, prontas para aparecer ao lado do campo. O schema pode definir a sua. */
z.config({
  customError: (issue) => {
    if (issue.code === "invalid_type")
      return issue.input == null ? "Preencha este campo." : "Valor inválido.";
    if (issue.code === "too_small") {
      if (issue.origin !== "string") return `O mínimo é ${issue.minimum}.`;
      return issue.minimum === 1
        ? "Preencha este campo."
        : `Use pelo menos ${issue.minimum} caracteres.`;
    }
    if (issue.code === "too_big") {
      if (issue.origin !== "string") return `O máximo é ${issue.maximum}.`;
      return `Use no máximo ${issue.maximum} caracteres.`;
    }
    return "Valor inválido.";
  },
});
