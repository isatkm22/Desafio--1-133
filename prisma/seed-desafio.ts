import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL não definida no .env");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const numeros = Array.from({ length: 133 }, (_, i) => ({
    numero: i + 1,
    valor: i + 1,
  }));

  await prisma.desafioNumero.createMany({
    data: numeros,
    skipDuplicates: true,
  });

  console.log("133 números criados/verificados no Neon.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());