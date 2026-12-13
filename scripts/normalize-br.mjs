import "dotenv/config";
import { PrismaClient } from "@prisma/client";

function parseBusinessRequirement(raw) {
  const value = (raw || "").trim();
  if (!value || value === "[]") return "";
  if (value.startsWith("[")) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        const first = parsed.find((item) => typeof item === "string" && item.trim());
        return first?.trim() || "";
      }
    } catch {
      // plain text
    }
  }
  return value;
}

const prisma = new PrismaClient();

try {
  const rows = await prisma.sow.findMany({
    select: { id: true, businessRequirements: true },
  });

  for (const row of rows) {
    const next = parseBusinessRequirement(row.businessRequirements);
    if (next !== row.businessRequirements) {
      await prisma.sow.update({
        where: { id: row.id },
        data: { businessRequirements: next },
      });
      console.log("updated", row.id, "=>", next.slice(0, 60));
    }
  }
  console.log("done");
} finally {
  await prisma.$disconnect();
}
