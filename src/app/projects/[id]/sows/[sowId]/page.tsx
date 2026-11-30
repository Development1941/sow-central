import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SowEditor } from "@/components/SowEditor";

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
      fields: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      milestones: { orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }] },
      deliverables: { orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }] },
      tags: { include: { tag: true } },
    },
  });

  if (!sow) notFound();

  const activity = await prisma.activityEvent.findMany({
    where: { entityType: "sow", entityId: sow.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <SowEditor
      sow={{
        id: sow.id,
        name: sow.name,
        description: sow.description,
        status: sow.status,
        version: sow.version,
        value: sow.value,
        currency: sow.currency,
        startDate: sow.startDate,
        endDate: sow.endDate,
        notes: sow.notes,
        tags: sow.tags.map((t) => t.tag.name),
        documents: sow.documents.map((d) => ({
          id: d.id,
          fileName: d.fileName,
          label: d.label,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          createdAt: d.createdAt.toISOString(),
        })),
        customFields: sow.fields.map((f) => ({
          id: f.id,
          label: f.label,
          value: f.value,
          sortOrder: f.sortOrder,
        })),
        milestones: sow.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          dueDate: m.dueDate,
          status: m.status,
          notes: m.notes,
        })),
        deliverables: sow.deliverables.map((d) => ({
          id: d.id,
          title: d.title,
          description: d.description,
          status: d.status,
          dueDate: d.dueDate,
        })),
        activity: activity.map((a) => ({
          id: a.id,
          action: a.action,
          detail: a.detail,
          createdAt: a.createdAt.toISOString(),
        })),
        project: {
          id: sow.project.id,
          name: sow.project.name,
          clientName: sow.project.client?.name ?? null,
        },
      }}
    />
  );
}
