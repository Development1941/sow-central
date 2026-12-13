import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
try {
  const projects = await prisma.project.count();
  const sows = await prisma.sow.count();
  console.log("DB OK", { projects, sows });
} finally {
  await prisma.$disconnect();
}
