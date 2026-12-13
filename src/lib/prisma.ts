import { PrismaClient } from "@prisma/client";
import { databaseUrlLooksLikeDirectSupabaseHost } from "@/lib/db-hints";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
}

if (process.env.NODE_ENV === "production") {
  const url = process.env.DATABASE_URL ?? "";
  if (databaseUrlLooksLikeDirectSupabaseHost(url)) {
    console.error(
      "[SOW] DATABASE_URL uses Supabase direct host (db.*). Use the pooler URL on Vercel — see .env.example.",
    );
  }
}
