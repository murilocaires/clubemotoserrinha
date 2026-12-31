import { randomUUID } from "node:crypto";
import { errorSchema, listBikeModelsSchema } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { afterAll, describe, expect, test } from "vitest";
import { TEST_DATABASE_URL } from "./database.ts";
import { createModel, testApp } from "./support.ts";

const db = createDatabase(TEST_DATABASE_URL);
const app = await testApp({ db });

afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

async function allSlugs() {
  const slugs: string[] = [];
  for (let page = 1; ; page++) {
    const response = await app.inject({
      url: "/bike-models",
      query: { page: `${page}`, pageSize: "50" },
    });
    const { items } = listBikeModelsSchema.parse(response.json());
    if (items.length === 0) return slugs;
    slugs.push(...items.map((item) => item.slug));
  }
}

describe("saúde", () => {
  test("responde ok com o banco no ar", async () => {
    const response = await app.inject("/health");
    expect([response.statusCode, response.json()]).toEqual([200, { status: "ok" }]);
  });

  test("responde 503 quando o banco não atende", async () => {
    const offline = createDatabase("postgresql://ninguem@127.0.0.1:1/nada");
    const isolated = await testApp({ db: offline });
    const response = await isolated.inject("/health");
    await isolated.close();
    expect([response.statusCode, response.json()]).toEqual([503, { status: "unavailable" }]);
  });
});

describe("catálogo", () => {
  test("mostra só modelo ativo que tem moto em operação", async () => {
    const [visible, inMaintenance, inactive, noBikes, onlyInactive] = await Promise.all([
      createModel(db),
      createModel(db, { units: ["MAINTENANCE"] }),
      createModel(db, { isActive: false }),
      createModel(db, { units: [] }),
      createModel(db, { units: ["INACTIVE"] }),
    ]);
    const slugs = await allSlugs();
    expect(slugs).toEqual(expect.arrayContaining([visible.slug, inMaintenance.slug]));
    for (const hidden of [inactive, noBikes, onlyInactive]) {
      expect(slugs).not.toContain(hidden.slug);
    }
  });

  test("não expõe campos internos", async () => {
    await createModel(db);
    const [item] = (await app.inject("/bike-models")).json().items;
    expect(Object.keys(item).sort()).toEqual([
      "available",
      "category",
      "dailyCents",
      "imageUrl",
      "monthlyCents",
      "name",
      "slug",
      "tagline",
      "weeklyCents",
    ]);
  });

  test("recusa paginação inválida apontando o campo", async () => {
    const response = await app.inject("/bike-models?pageSize=500");
    expect(response.statusCode).toBe(400);
    const error = errorSchema.parse(response.json());
    expect(error.code).toBe("INVALID_INPUT");
    expect(error.fields).toEqual({ pageSize: "O máximo é 50." });
  });

  test("o banco recusa preço zero ou negativo", async () => {
    const data = { slug: randomUUID(), name: "x", dailyCents: 0, weeklyCents: 1, monthlyCents: 1 };
    await expect(db.bikeModel.create({ data })).rejects.toThrow(/BikeModel_rates_positive/);
  });
});

describe("acesso e erros", () => {
  test("a api não sobe com rota sem política de acesso", async () => {
    const other = await testApp({ db });
    expect(() => other.get("/esquecida", async () => "x")).toThrow(/sem política de acesso/);
  });

  test("rota não pública recusa quem não entrou", async () => {
    const other = await testApp({ db });
    other.get("/privada", { config: { access: "admin" } }, async () => "segredo");
    const response = await other.inject("/privada");
    expect(response.statusCode).toBe(401);
    expect(response.body).not.toContain("segredo");
  });

  test("erro inesperado não vaza detalhe interno", async () => {
    const other = await testApp({ db });
    other.get("/quebra", { config: { access: "public" } }, async () => {
      throw new Error("senha do banco");
    });
    const response = await other.inject("/quebra");
    expect(errorSchema.parse(response.json()).code).toBe("INTERNAL");
    expect(response.body).not.toContain("senha");
  });

  test("url malformada também responde no formato padrão", async () => {
    const response = await app.inject("/%");
    expect(response.statusCode).toBe(400);
    expect(errorSchema.parse(response.json()).code).toBe("INVALID_INPUT");
  });

  test("excesso de pedidos sai com o código próprio", async () => {
    const other = await testApp({ db });
    other.get("/excesso", { config: { access: "public" } }, async () => {
      throw Object.assign(new Error("limite"), { statusCode: 429 });
    });
    const response = await other.inject("/excesso");
    expect(errorSchema.parse(response.json()).code).toBe("RATE_LIMITED");
  });

  test("endereço inexistente responde 404 no formato padrão", async () => {
    const response = await app.inject("/nada-aqui");
    expect(response.statusCode).toBe(404);
    expect(errorSchema.parse(response.json()).code).toBe("NOT_FOUND");
  });

  test("o log não guarda dado do registro nem query string", async () => {
    const lines: string[] = [];
    const other = await testApp({
      db,
      log: { level: "info", stream: { write: (line) => lines.push(line) } },
    });
    const secret = `segredo-${randomUUID()}`;
    const data = { slug: secret, name: secret, dailyCents: 0, weeklyCents: 1, monthlyCents: 1 };
    other.get("/viola-regra", { config: { access: "public" } }, () =>
      db.bikeModel.create({ data }),
    );
    other.get("/argumento-invalido", { config: { access: "public" } }, () =>
      db.bikeModel.create({ data: { ...data, dailyCents: secret as unknown as number } }),
    );
    for (const url of ["/viola-regra", "/argumento-invalido", `/nada?cpf=${secret}`]) {
      await other.inject(url);
    }
    other.log.info({ customer: { document: secret }, phone: secret }, "mascarado");
    const output = lines.join("");
    expect(output).not.toContain(secret);
    expect(output).toContain("23514");
    expect(output).toContain('"path":"/nada"');
  });
});
