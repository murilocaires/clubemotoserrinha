/**
 * IP de quem se conectou ao proxy da borda. Só o último valor é confiável: o proxy o acrescenta
 * no fim, e tudo que vem antes foi escrito pelo próprio visitante. Vale para um único proxy.
 */
export const lastForwardedIp = (header: string | null): string | undefined =>
  header?.split(",").at(-1)?.trim() || undefined;
