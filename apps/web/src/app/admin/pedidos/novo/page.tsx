import { addDays, countDays, periodErrors, STAFF_LIMITS, todayInBahia } from "@clube/contracts";
import type { Metadata } from "next";
import Form from "next/form";
import { CounterForm } from "@/components/admin/counter-form";
import { BackLink } from "@/components/common/back-link";
import { boxClass, Empty, PanelBox } from "@/components/common/panel-box";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { listFreeBikes } from "@/lib/admin-api";
import { readPeriod } from "@/lib/booking-fields";

const text = panel.counter;
export const metadata: Metadata = { title: text.title };

export default async function CounterPage({ searchParams }: PageProps<"/admin/pedidos/novo">) {
  const { retirada, devolucao } = await searchParams;
  const typed = readPeriod(
    new URLSearchParams([
      ["retirada", String(retirada ?? "")],
      ["devolucao", String(devolucao ?? "")],
    ]),
  );
  const today = todayInBahia();
  const isComplete = typed.startDate !== "" && typed.endDate !== "";
  const errors = isComplete ? periodErrors(typed, today, STAFF_LIMITS) : null;
  const models = isComplete && !errors ? await listFreeBikes(typed) : null;
  const startDate = typed.startDate || today;

  return (
    <div className="max-w-176">
      <BackLink href="/admin/pedidos" label={panel.bookings.title} />
      <h1 className="mt-1 font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.text}</p>
      <div className="space-y-7">
        <PanelBox title={text.dates}>
          <Form
            action="/admin/pedidos/novo"
            // Volta aos valores do endereço quando a busca muda.
            key={`${typed.startDate}${typed.endDate}`}
            className={`grid items-start gap-4 p-5 sm:grid-cols-2 ${boxClass}`}
          >
            <Field
              name="retirada"
              type="date"
              label={text.start}
              defaultValue={startDate}
              min={today}
              required
              error={errors?.startDate}
            />
            <Field
              name="devolucao"
              type="date"
              label={text.end}
              defaultValue={typed.endDate}
              min={addDays(today, 1)}
              required
              error={errors?.endDate}
            />
            <div className="sm:col-span-2">
              <Button type="submit" variant="secondary">
                {text.search}
              </Button>
            </div>
          </Form>
        </PanelBox>
        {models === null && <p className="text-sm text-text-muted">{text.noDates}</p>}
        {models?.length === 0 && <Empty {...text.empty} />}
        {models && models.length > 0 && (
          <CounterForm
            key={`${typed.startDate}${typed.endDate}`}
            period={typed}
            days={countDays(typed)}
            models={models}
          />
        )}
      </div>
    </div>
  );
}
