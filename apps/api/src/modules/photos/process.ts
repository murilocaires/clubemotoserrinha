import sharp from "sharp";
import { HttpError } from "../../errors.ts";

const MAX_SIDE = 1200;
/** Cobre a foto de 50 MP dos celulares atuais. */
const MAX_PIXELS = 64_000_000;
/** O JPEG progressivo é aberto inteiro na memória: 64 MP passariam de 450 MB. */
const MAX_PROGRESSIVE_PIXELS = 24_000_000;
const FORMATS = ["jpeg", "png", "webp"];

let queue: Promise<unknown> = Promise.resolve();

/** Uma por vez: fotos grandes convertidas juntas esgotariam a memória do servidor. */
export function toWebp(file: Buffer): Promise<Uint8Array<ArrayBuffer>> {
  const result = queue.then(() => convert(file));
  queue = result.catch(() => undefined);
  return result;
}

/** Só aceita o que for imagem de verdade. Regravar descarta metadados, como o local da foto. */
async function convert(file: Buffer): Promise<Uint8Array<ArrayBuffer>> {
  try {
    const image = sharp(file, { limitInputPixels: MAX_PIXELS });
    const { format, width, height, isProgressive } = await image.metadata();
    if (!format || !FORMATS.includes(format)) throw new Error("formato não aceito");
    if (isProgressive && width * height > MAX_PROGRESSIVE_PIXELS) {
      throw new Error("foto progressiva grande demais");
    }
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
      "Não conseguimos ler esta foto. Envie um arquivo JPG, PNG ou WebP menor.",
    );
  }
}
