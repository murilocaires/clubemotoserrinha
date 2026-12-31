import Image from "next/image";
import { panel } from "@/content/panel";

/** Foto do modelo sobre fundo claro, ou o aviso de que falta. Preenche o elemento de fora. */
export function ModelPhoto({ src, alt }: { src: string | null; alt: string }) {
  return (
    <div className="relative grid h-full place-items-center bg-action-soft">
      {src ? (
        <div className="absolute inset-x-4 inset-y-6">
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(min-width: 80rem) 24rem, (min-width: 48rem) 45vw, 90vw"
            className="object-contain mix-blend-multiply"
          />
        </div>
      ) : (
        <span className="text-sm text-text-muted">{panel.fleet.noPhoto}</span>
      )}
    </div>
  );
}
