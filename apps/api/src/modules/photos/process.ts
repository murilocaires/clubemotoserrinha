import sharp from "sharp";
import { HttpError } from "../../errors.ts";

const MAX_SIDE = 1200;
/** Cobre a foto de 50 MP dos celulares atuais e barra imagem feita para esgotar a memória. */
const MAX_PIXELS = 64_000_000;
const FORMATS = ["jpeg", "png", "webp"];

/** Só aceita o que for imagem de verdade. Regravar descarta metadados, como o local da foto. */
export async function toWebp(file: Buffer): Promise<Uint8Array<ArrayBuffer>> {
  try {
    const image = sharp(file, { limitInputPixels: MAX_PIXELS });
    const { format } = await image.metadata();
    if (!format || !FORMATS.includes(format)) throw new Error("formato não aceito");
    const data = await image
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    return new Uint8Array(data);
  } catch {
    throw new HttpError(
      400,
      "INVALID_INPUT",
      "Não conseguimos ler esta foto. Envie um arquivo JPG, PNG ou WebP.",
    );
  }
}
