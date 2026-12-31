"use client";

import { Bell, BellOff, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { getLatestBooking } from "@/lib/panel-client";
import { playChime, readSoundChoice, saveSoundChoice, unlockSound } from "@/lib/sound";

const text = panel.alerts;
const INTERVAL_MS = 20_000;
type Alert = { id: string; modelName: string };

/** Fora da aba, o aviso do sistema aparece por cima. O Android só aceita por outro caminho. */
function notify(message: string) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return;
  try {
    new Notification(text.title, { body: message, tag: "pedido-novo" });
  } catch {}
}

/** Com o painel aberto, avisa na tela e com som quando chega pedido do site (RP-33). */
export function BookingAlert() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [alert, setAlert] = useState<Alert | null>(null);
  const [hasSound, setHasSound] = useState(false);
  const soundOn = useRef(false);
  const soundButton = useRef<HTMLButtonElement>(null);

  function choose(isOn: boolean) {
    soundOn.current = isOn;
    setHasSound(isOn);
  }

  useEffect(() => {
    const isOn = readSoundChoice();
    soundOn.current = isOn;
    setHasSound(isOn);
    // Depois de recarregar, o navegador só libera o som no primeiro toque na página.
    if (isOn) window.addEventListener("pointerdown", unlockSound, { once: true });
    return () => window.removeEventListener("pointerdown", unlockSound);
  }, []);

  useEffect(() => {
    /** Momento do último pedido já visto; `null` até a primeira resposta. */
    let seen: string | null = null;
    let isChecking = false;
    let isOver = false;

    async function check() {
      if (isChecking || isOver) return;
      isChecking = true;
      const result = await getLatestBooking();
      isChecking = false;
      if (isOver || !result) return;
      if (result === "signedOut") return stop();
      const { latest } = result;
      const isNew = seen !== null && latest !== null && latest.createdAt > seen;
      seen = latest && latest.createdAt > (seen ?? "") ? latest.createdAt : (seen ?? "");
      if (!isNew) return;
      setAlert(latest);
      if (soundOn.current) {
        playChime();
        notify(text.message(latest.modelName));
      }
      router.refresh();
    }

    const checkWhenVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    function stop() {
      isOver = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkWhenVisible);
    }
    const timer = setInterval(check, INTERVAL_MS);
    document.addEventListener("visibilitychange", checkWhenVisible);
    void check();
    return stop;
  }, [router]);

  function toggle() {
    const isOn = !hasSound;
    choose(isOn);
    saveSoundChoice(isOn);
    if (!isOn) return;
    // Toca na hora: a pessoa confere o volume.
    playChime();
    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }

  const Icon = hasSound ? Bell : BellOff;
  return (
    <>
      <button
        ref={soundButton}
        type="button"
        aria-label={hasSound ? text.disable : text.enable}
        title={hasSound ? text.disable : text.enable}
        disabled={!hydrated}
        onClick={toggle}
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control px-2.5 text-xs hover:bg-surface-soft max-md:ml-auto"
      >
        <Icon aria-hidden="true" className="size-4.5" />
        {hasSound ? text.on : text.off}
      </button>
      <div role="status" className="fixed inset-x-4.5 bottom-4.5 z-20 md:left-auto md:w-104">
        {alert && (
          <div className="flex items-start gap-3 rounded-card border border-border-control bg-action-soft p-4 shadow-lift">
            <Bell aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="wrap-anywhere font-semibold">{text.message(alert.modelName)}</p>
              <Link
                href={`/admin/pedidos/${alert.id}`}
                onClick={() => setAlert(null)}
                className={`mt-3 ${buttonVariants.secondary}`}
              >
                {text.open}
              </Link>
            </div>
            <button
              type="button"
              aria-label={text.close}
              onClick={() => {
                setAlert(null);
                // O botão tocado some; sem isto o foco voltaria ao topo.
                soundButton.current?.focus();
              }}
              className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
