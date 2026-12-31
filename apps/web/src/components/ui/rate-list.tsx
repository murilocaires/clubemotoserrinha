export type Rate = { label: string; value: string };

/** Preços de dia, semana e mês, em colunas. Período sem preço não entra em `rates`. */
export function RateList({ rates }: { rates: Rate[] }) {
  return (
    <dl className="grid grid-cols-3 border-border border-y py-4.5">
      {rates.map((rate) => (
        <div key={rate.label} className="border-border not-first:border-l not-first:pl-3">
          <dt className="text-text-muted text-xs">{rate.label}</dt>
          <dd className="mt-1.5 whitespace-nowrap font-bold text-sm tabular-nums">{rate.value}</dd>
        </div>
      ))}
    </dl>
  );
}
