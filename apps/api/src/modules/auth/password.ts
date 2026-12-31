import { hash, verify } from "@node-rs/argon2";

// Argon2id é o padrão da biblioteca. Parâmetros mínimos recomendados pela OWASP.
const OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const MIN_PASSWORD_LENGTH = 12;

export const hashPassword = (password: string): Promise<string> => hash(password, OPTIONS);

const decoy = hashPassword("ninguém usa esta senha");

/** Sem conta, compara mesmo assim: o tempo de resposta não revela quais e-mails existem. */
export async function verifyPassword(
  passwordHash: string | undefined,
  password: string,
): Promise<boolean> {
  const matches = await verify(passwordHash ?? (await decoy), password);
  return matches && passwordHash !== undefined;
}
