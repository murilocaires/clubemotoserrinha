import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { panel } from "@/content/panel";
import type { WriteResult } from "@/lib/panel-client";

type Outcome = { tone: "success" | "danger"; message: string };

/**
 * Ciclo de toda gravação do painel: trava, avisa o resultado e recarrega os dados da página.
 * Sessão vencida volta para "Entrar".
 */
export function useSave() {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const busy = sending || refreshing;

  /** Devolve a resposta para a tela cuidar dos campos; `null` se já havia gravação em curso. */
  async function save(
    write: () => Promise<WriteResult>,
    message: string,
    failedMessage: string = panel.model.failed,
    { refreshOnFailure = true } = {},
  ): Promise<WriteResult | null> {
    if (busy) return null;
    setSending(true);
    setOutcome(null);
    const result = await write();
    setSending(false);
    if (result.kind === "unauthenticated") {
      router.replace("/entrar");
      return result;
    }
    if (result.kind === "done") setOutcome({ tone: "success", message });
    else {
      const text = result.kind === "refused" ? result.message : failedMessage;
      setOutcome({ tone: "danger", message: text });
    }
    if (result.kind !== "failed" || refreshOnFailure) startRefresh(() => router.refresh());
    return result;
  }

  return { busy, outcome, setOutcome, save };
}
