const formatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const formatCents = (cents: number) => formatter.format(cents / 100);

const inputFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  useGrouping: false,
});

/** Para preencher o campo: 8550 vira "85,50". */
export const centsToInput = (cents: number | null): string =>
  cents === null ? "" : inputFormatter.format(cents / 100);

/**
 * Lê o valor como se escreve no Brasil: "85", "85,5", "1.650,00" ou "R$ 1.650".
 * Ponto só vale separando milhares; "85.50" é recusado em vez de virar 8.550.
 */
export function parseReais(text: string): number | null {
  const match = /^(?:R\$)?\s*(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const [, reais = "", cents = ""] = match;
  return Number(reais.replaceAll(".", "")) * 100 + Number(cents.padEnd(2, "0"));
}
