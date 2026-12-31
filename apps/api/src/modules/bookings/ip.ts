import { createHmac } from "node:crypto";
import { isIPv6 } from "node:net";

/** O que identifica a conexão. Em IPv6 só o /64: o resto cada aparelho troca à vontade. */
export function ipBucket(ip: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1];
  if (mapped) return mapped;
  const [address = ""] = ip.split("%");
  if (!isIPv6(address)) return ip;

  // URL põe o endereço na forma canônica: minúsculas, sem zeros à esquerda e sem parte decimal.
  const canonical = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const [left = "", right = ""] = canonical.split("::");
  const head = left.split(":").filter(Boolean);
  const tail = right.split(":").filter(Boolean);
  const zeros = Array<string>(8 - head.length - tail.length).fill("0");
  return `${[...head, ...zeros, ...tail].slice(0, 4).join(":")}::/64`;
}

export const hashValue = (value: string, secret: string): string =>
  createHmac("sha256", secret).update(value).digest("hex");

export const hashIp = (ip: string, secret: string): string => hashValue(ipBucket(ip), secret);
