type AvailabilityProps = { children: string; unavailable?: boolean };

/** Situação da moto: ponto colorido sempre acompanhado do texto. */
export function Availability({ children, unavailable = false }: AvailabilityProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs ${unavailable ? "text-warning" : "text-accent"}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
