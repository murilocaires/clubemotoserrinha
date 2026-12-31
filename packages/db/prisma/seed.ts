import { createDatabase } from "../src/index.ts";
import { databaseUrl } from "../src/url.ts";

const { hostname } = new URL(databaseUrl());
if (process.env.NODE_ENV !== "development" || !["localhost", "127.0.0.1"].includes(hostname)) {
  throw new Error("O seed tem dados fictícios e só roda em banco local.");
}

// Exemplos para apresentação. Motos, placas e preços reais são cadastrados no painel (RN-05).
const models = [
  {
    slug: "honda-pop-110i",
    name: "Honda Pop 110i",
    category: "Econômica",
    tagline: "Leve no dia a dia. Leve no bolso.",
    imageUrl: "/images/pop.webp",
    dailyCents: 7000,
    weeklyCents: 40000,
    monthlyCents: 140000,
  },
  {
    slug: "honda-cg-160",
    name: "Honda CG 160",
    category: "Versátil",
    tagline: "Mais possibilidades para a sua rotina.",
    imageUrl: "/images/cg.webp",
    dailyCents: 8500,
    weeklyCents: 50000,
    monthlyCents: 175000,
  },
  {
    slug: "yamaha-factor-150",
    name: "Yamaha Factor 150",
    category: "Conforto",
    tagline: "Conforto para ir mais longe.",
    imageUrl: "/images/factor.webp",
    dailyCents: 8000,
    weeklyCents: 47000,
    monthlyCents: 165000,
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
