import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SowEditor } from "@/components/SowEditor";
import { parseBusinessRequirement } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string; sowId: string }> };

export default async function SowPage({ params }: Props) {
  const { id, sowId } = await params;
  const sow = await prisma.sow.findFirst({
    where: { id: sowId, projectId: id },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          client: { select: { id: true, name: true } },
        },
      },
      documents: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!sow) notFound();

  return (
    <SowEditor
      sow={{
        id: sow.id,
        name: sow.name,
        documents: sow.documents.map((d) => ({
          id: d.id,
          fileName: d.fileName,
          label: d.label,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          createdAt: d.createdAt.toISOString(),
        })),
        businessRequirement: parseBusinessRequirement(sow.businessRequirements),
        technology: sow.technology,
        databaseUsed: sow.databaseUsed,
        summaryFlow: sow.summaryFlow,
        features: sow.features,
        project: {
          id: sow.project.id,
          name: sow.project.name,
          clientName: sow.project.client?.name ?? null,
        },
      }}
    />
  );
}
