type PriceSummaryProps = {
  /** Ex.: "8 dias de locação". */
  label: string;
  /** Já formatado. Ausente enquanto não há datas. */
  total?: string | undefined;
  /** Ex.: "1 semana + 1 diária", ou o que falta para ver o total. */
  detail: string;
};

/** Mantém a mesma altura vazio e com total, para a tela não pular. */
export function PriceSummary({ label, total, detail }: PriceSummaryProps) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <div>
        <p className="text-sm">{label}</p>
        <p className="mt-1 text-text-muted text-xs">{detail}</p>
      </div>
      {total && (
        <p className="whitespace-nowrap font-bold text-[1.6875rem] tabular-nums tracking-tight">
          {total}
        </p>
      )}
    </div>
  );
}
