import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const NAMES = ["Joshua", "Rakhee/Brian"];
const prisma = new PrismaClient();

try {
  for (const name of NAMES) {
    const existing = await prisma.client.findFirst({ where: { name } });
    if (existing) {
      console.log("exists", name, existing.id);
      continue;
    }
    const created = await prisma.client.create({ data: { name } });
    console.log("created", name, created.id);
  }
} finally {
  await prisma.$disconnect();
}
