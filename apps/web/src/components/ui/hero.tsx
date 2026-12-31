import type { ReactNode } from "react";
import { MotorcycleArt } from "./motorcycle-art";

type HeroProps = {
  title: string;
  /** Link de volta, acima do título. */
  back?: ReactNode;
  /** Frase de apoio ou preços. */
  children?: ReactNode;
  /** Foto da moto (`next/image` com `fill`). Sem ela, entra o desenho da marca. */
  photo?: ReactNode;
};

/** Faixa de abertura, de borda a borda: a continuação do cabeçalho. */
export function Hero({ title, back, children, photo }: HeroProps) {
  return (
    <section className="bg-surface-strong text-text-on-strong [&_:focus-visible]:outline-action">
      <div className="mx-auto grid max-w-5xl gap-x-8 gap-y-4 px-4 pt-4 md:grid-cols-2 md:pt-8">
        <div className="md:self-center md:pb-10">
          {back}
          <h1 className="text-balance font-bold text-3xl tracking-tight lg:text-5xl">{title}</h1>
          {children && <div className="mt-3">{children}</div>}
        </div>
        {photo ? (
          <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-panel bg-surface-soft md:mb-8">
            {photo}
          </div>
        ) : (
          <MotorcycleArt className="mx-auto block h-32 max-w-full md:h-auto md:w-full md:max-w-96 md:self-end md:justify-self-end" />
        )}
      </div>
    </section>
  );
}
