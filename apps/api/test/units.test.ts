import { databaseUrl } from "@clube/db";
import { expect, test } from "vitest";
import { loadConfig } from "../src/config.ts";
import { hashIp, ipBucket } from "../src/modules/bookings/ip.ts";
import { retryAfter } from "../src/modules/bookings/limits.ts";

test.each([
  ["203.0.113.7", "203.0.113.7"],
  ["::ffff:203.0.113.7", "203.0.113.7"],
  ["2001:DB8:1:2:aaaa:bbbb:cccc:dddd", "2001:db8:1:2::/64"],
  ["2001:0db8:0001:0002::1", "2001:db8:1:2::/64"],
  ["2001:db8::1", "2001:db8:0:0::/64"],
  ["::1", "0:0:0:0::/64"],
  ["fe80::1%eth0", "fe80:0:0:0::/64"],
])("o IP %s conta como %s", (ip, bucket) => {
  expect(ipBucket(ip)).toBe(bucket);
});

test("o IP embaralhado não o revela e depende do segredo", () => {
  const hash = hashIp("203.0.113.7", "a");
  expect(hash).toMatch(/^[0-9a-f]{64}$/);
  expect(hashIp("203.0.113.7", "b")).not.toBe(hash);
});

test("o limite vale por 24 h exatas e a espera vai até a hora cheia de Serrinha", () => {
  const reachedAt = new Date("2027-03-10T17:20:00Z");
  expect(retryAfter(reachedAt, new Date("2027-03-11T17:19:59Z"))).toEqual({
    seconds: 40 * 60 + 1,
    label: "11/03/2027, a partir de 15h",
  });
  expect(retryAfter(reachedAt, new Date("2027-03-11T17:20:00Z"))).toBeNull();
});

test("a hora arredondada pode cair no dia seguinte", () => {
  const retry = retryAfter(new Date("2027-03-10T02:20:00Z"), new Date("2027-03-10T12:00:00Z"));
  expect(retry?.label).toBe("11/03/2027, a partir de 0h");
});

test("em produção a api não sobe sem o segredo do IP nem com segredo curto", () => {
  expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(/IP_HASH_SECRET/);
  // Esquecer NODE_ENV não pode abrir a guarda.
  expect(() => loadConfig({})).toThrow(/IP_HASH_SECRET/);
  expect(() => loadConfig({ NODE_ENV: "production", IP_HASH_SECRET: "curto" })).toThrow(
    /IP_HASH_SECRET/,
  );
});

test("o banco local só vale em desenvolvimento e teste declarados", () => {
  expect(databaseUrl({ NODE_ENV: "development" })).toContain("localhost");
  expect(() => databaseUrl({})).toThrow(/DATABASE_URL/);
  expect(() => databaseUrl({ NODE_ENV: "production" })).toThrow(/DATABASE_URL/);
});

test("em desenvolvimento o segredo é sorteado e só o loopback é confiável", () => {
  const config = loadConfig({ NODE_ENV: "development", IP_HASH_SECRET: "", TRUSTED_PROXIES: "" });
  expect(config.TRUSTED_PROXIES).toBe("loopback");
  expect(config.IP_HASH_SECRET).toHaveLength(64);
  expect(loadConfig({ NODE_ENV: "test" }).IP_HASH_SECRET).not.toBe(config.IP_HASH_SECRET);
});
