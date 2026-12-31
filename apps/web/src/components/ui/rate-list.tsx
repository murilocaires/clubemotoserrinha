export type Rate = { label: string; value: string };

/** Preços de dia, semana e mês. Período sem preço não entra em `rates`. */
export function RateList({ rates, onStrong = false }: { rates: Rate[]; onStrong?: boolean }) {
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-2">
      {rates.map((rate) => (
        <div key={rate.label}>
          <dt className={`text-sm ${onStrong ? "text-text-on-strong-muted" : "text-text-muted"}`}>
            {rate.label}
          </dt>
          <dd className="font-semibold tabular-nums">{rate.value}</dd>
        </div>
      ))}
    </dl>
  );
}
