/** Pares de rótulo e valor, como o resumo do pedido confirmado. */
export function DataList({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="divide-y divide-border border-border border-y">
      {items.map((item) => (
        <div key={item.label} className="flex flex-wrap justify-between gap-x-4 py-3">
          <dt className="text-text-muted">{item.label}</dt>
          <dd className="font-medium tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
