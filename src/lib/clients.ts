import { prisma } from "@/lib/prisma";
import { CLIENT_OPTIONS } from "@/lib/types";

export async function ensureFixedClients() {
  const existing = await prisma.client.findMany({
    where: { name: { in: [...CLIENT_OPTIONS] } },
    select: { id: true, name: true },
  });
  const byName = new Map(existing.map((c) => [c.name, c]));

  for (const name of CLIENT_OPTIONS) {
    if (!byName.has(name)) {
      const created = await prisma.client.create({
        data: { name },
        select: { id: true, name: true },
      });
      byName.set(created.name, created);
    }
  }

  return CLIENT_OPTIONS.map((name) => byName.get(name)!).filter(Boolean);
}
