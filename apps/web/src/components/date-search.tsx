import { addDays, MAX_ADVANCE_DAYS, MAX_RENTAL_DAYS, type RentalPeriod } from "@clube/contracts";
import { ArrowRight, CalendarDays } from "lucide-react";
import Form from "next/form";
import { useId } from "react";
import { SearchButton } from "@/components/search-button";
import { catalog } from "@/content/catalog";

type DateSearchProps = {
  period: RentalPeriod;
  /** Calculado no servidor: o relógio do celular pode errar. */
  today: string;
  action: string;
  errors?: { [field in keyof RentalPeriod]?: string | undefined };
  category?: string | undefined;
};

/** Formulário comum, por GET: funciona até antes do JavaScript carregar. */
export function DateSearch({ period, today, action, errors, category }: DateSearchProps) {
  const lastStart = addDays(today, MAX_ADVANCE_DAYS);
  return (
    <Form
      action="/motos"
      className="grid grid-cols-2 items-start gap-4 md:grid-cols-[1fr_auto_1fr_auto] md:gap-6"
    >
      {category && <input type="hidden" name="categoria" value={category} />}
      <DateInput
        name="retirada"
        label={catalog.search.start}
        defaultValue={period.startDate}
        min={today}
        max={lastStart}
        error={errors?.startDate}
      />
      <ArrowRight aria-hidden="true" className="mt-7.5 size-4 text-text-muted max-md:hidden" />
      <DateInput
        name="devolucao"
        label={catalog.search.end}
        defaultValue={period.endDate}
        min={addDays(today, 1)}
        max={addDays(lastStart, MAX_RENTAL_DAYS)}
        error={errors?.endDate}
      />
      <div className="max-md:col-span-2 md:mt-3 md:min-w-46 lg:min-w-58">
        <SearchButton>{action}</SearchButton>
      </div>
    </Form>
  );
}

type DateInputProps = {
  name: string;
  label: string;
  defaultValue: string;
  min: string;
  max: string;
  error?: string | undefined;
};

function DateInput({ label, error, ...props }: DateInputProps) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="flex items-center gap-2 text-text-muted text-xs">
        <CalendarDays aria-hidden="true" className="size-4" />
        {label}
      </label>
      <input
        {...props}
        // Volta ao valor da URL quando a busca muda.
        key={props.defaultValue}
        id={id}
        type="date"
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="block min-h-11 w-full min-w-0 border-border-control border-b bg-transparent font-bold text-base aria-invalid:border-danger"
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 font-medium text-danger text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
