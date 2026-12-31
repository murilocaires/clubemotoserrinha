import { createDatabase } from "../src/index.ts";
import { databaseUrl } from "../src/url.ts";

const { hostname } = new URL(databaseUrl());
if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(hostname)) {
  throw new Error("O seed tem dados fictícios e só roda em banco local.");
}

// Motos, placas e preços fictícios. Os reais são cadastrados no painel (RN-05).
const models = [
  {
    slug: "exemplo-110",
    name: "Moto Exemplo 110",
    dailyCents: 6000,
    weeklyCents: 35000,
    monthlyCents: 120000,
  },
  {
    slug: "exemplo-150",
    name: "Moto Exemplo 150",
    dailyCents: 7000,
    weeklyCents: 42000,
    monthlyCents: 150000,
  },
  {
    slug: "exemplo-160",
    name: "Moto Exemplo 160",
    dailyCents: 8000,
    weeklyCents: 48000,
    monthlyCents: 170000,
  },
  {
    // Só diária: semana e mês são opcionais (RP-02).
    slug: "exemplo-125",
    name: "Moto Exemplo 125",
    dailyCents: 6500,
    weeklyCents: null,
    monthlyCents: null,
  },
];

const db = createDatabase();
try {
  for (const [index, model] of models.entries()) {
    const { id } = await db.bikeModel.upsert({
      where: { slug: model.slug },
      create: model,
      update: model,
    });
    for (const unit of [1, 2]) {
      const plate = `TST${index}X0${unit}`;
      await db.bike.upsert({
        where: { plate },
        create: { plate, modelId: id },
        update: { modelId: id },
      });
    }
  }
} finally {
  await db.$disconnect();
}
