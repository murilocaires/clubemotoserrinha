import Image from "next/image";
import { MotorcycleArt } from "./motorcycle-art";

type BikePhotoProps = {
  src: string | null;
  alt: string;
  category: string | null;
  caption: string;
  sizes: string;
  /** Foto principal da página: carrega primeiro. */
  priority?: boolean;
};

/** Foto da moto sobre fundo claro. Sem foto cadastrada, entra o desenho da marca. */
export function BikePhoto({ src, alt, category, caption, sizes, priority }: BikePhotoProps) {
  return (
    <div className={`relative h-full ${src ? "bg-surface-soft" : "bg-surface-strong"}`}>
      {src ? (
        <div className="absolute inset-x-5 top-9 bottom-6">
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            preload={priority}
            className="object-contain mix-blend-multiply"
          />
        </div>
      ) : (
        <MotorcycleArt className="absolute inset-x-5 bottom-0 mx-auto h-4/5 max-w-[calc(100%-2.5rem)]" />
      )}
      {category && (
        <span className="absolute top-4 left-4.5 rounded-control border border-border bg-surface px-2.5 py-1 text-text-muted text-xs">
          {category}
        </span>
      )}
      {src && (
        <span className="absolute right-3.5 bottom-1.5 text-text-muted text-xs">{caption}</span>
      )}
    </div>
  );
}
