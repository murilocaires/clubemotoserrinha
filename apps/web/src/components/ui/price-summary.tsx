type PriceSummaryProps = {
  /** Ex.: "Total por 8 dias". */
  label: string;
  /** Já formatado. Ausente enquanto não há datas ou o cálculo não chegou. */
  total?: string | undefined;
  /** Ex.: "1 semana + 1 diária", ou o que falta para ver o total. */
  detail: string;
  loading?: boolean;
};

/** Mantém a mesma altura vazio, carregando e com total, para a tela não pular. */
export function PriceSummary({ label, total, detail, loading = false }: PriceSummaryProps) {
  return (
    <div className="flex min-h-32 flex-col justify-center rounded-panel bg-surface-soft p-4 md:px-6">
      <p className="font-medium">{label}</p>
      {loading && (
        <div
          aria-hidden="true"
          className="my-1 h-7 w-36 motion-safe:animate-pulse rounded-control bg-border"
        />
      )}
      {!loading && total && (
        <p className="font-bold text-3xl tabular-nums tracking-tight">{total}</p>
      )}
      <p className="text-text-muted">{detail}</p>
    </div>
  );
}
