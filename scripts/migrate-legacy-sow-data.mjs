import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function parseCustomFields(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (f) =>
        f &&
        typeof f === "object" &&
        typeof f.label === "string" &&
        typeof f.value === "string"
    );
  } catch {
    return [];
  }
}

async function main() {
  const sows = await prisma.sow.findMany();
  console.log(`Migrating ${sows.length} SOW(s)…`);

  for (const sow of sows) {
    // Client string → Client record + project.clientId
    const clientName = (sow.client || "").trim();
    if (clientName) {
      let client = await prisma.client.findFirst({
        where: { name: { equals: clientName, mode: "insensitive" } },
      });
      if (!client) {
        client = await prisma.client.create({
          data: { name: clientName },
        });
      }
      const project = await prisma.project.findUnique({ where: { id: sow.projectId } });
      if (project && !project.clientId) {
        await prisma.project.update({
          where: { id: project.id },
          data: { clientId: client.id },
        });
      }
    }

    // Single file → SowDocument
    if (sow.filePath && sow.fileName) {
      const existing = await prisma.sowDocument.findFirst({
        where: { sowId: sow.id, filePath: sow.filePath },
      });
      if (!existing) {
        await prisma.sowDocument.create({
          data: {
            sowId: sow.id,
            fileName: sow.fileName,
            filePath: sow.filePath,
            label: "Primary",
          },
        });
      }
    }

    // JSON customFields → SowCustomField rows
    const fields = parseCustomFields(sow.customFields);
    const fieldCount = await prisma.sowCustomField.count({ where: { sowId: sow.id } });
    if (fieldCount === 0 && fields.length > 0) {
      await prisma.sowCustomField.createMany({
        data: fields.map((f, i) => ({
          sowId: sow.id,
          label: f.label,
          value: f.value,
          sortOrder: i,
        })),
      });
    }
  }

  console.log("Legacy SOW data migrated.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
