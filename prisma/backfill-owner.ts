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
  const ownerEmail = process.env.OWNER_EMAIL ?? "owner@desafio-1-133.local";
  const ownerChatId = process.env.TELEGRAM_ALLOWED_CHAT_ID ?? "9101351946";

  const owner = await prisma.user.upsert({
    where: { email: ownerEmail },
    update: { telegramChatId: ownerChatId },
    create: {
      email: ownerEmail,
      name: "Conta Principal",
      telegramChatId: ownerChatId,
    },
  });

  console.log("Usuário dono pronto:", owner.id, owner.telegramChatId);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });