import { useEffect, useRef } from "react";
import { Notice } from "@/components/ui/notice";

type OutcomeProps = {
  outcome: { tone: "success" | "danger"; message: string } | null;
  /** Leva o foco ao aviso. Use quando o botão que a pessoa tocou some da tela. */
  takeFocus?: boolean;
};

/** Região que anuncia o resultado. Existe vazia para o leitor de tela perceber a mudança. */
export function OutcomeMessage({ outcome, takeFocus = false }: OutcomeProps) {
  const region = useRef<HTMLDivElement>(null);

  // Só depois de desenhado: antes disso o aviso ainda não existe para receber o foco.
  useEffect(() => {
    if (outcome && takeFocus) region.current?.focus();
  }, [outcome, takeFocus]);

  return (
    <div ref={region} tabIndex={-1} aria-live="polite" className="focus:outline-none">
      {outcome && (
        <div className="mb-5">
          <Notice tone={outcome.tone} title={outcome.message} />
        </div>
      )}
    </div>
  );
}
