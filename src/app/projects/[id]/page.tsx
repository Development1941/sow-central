import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProjectDetail } from "@/components/ProjectDetail";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const [project, clients] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        client: true,
        tags: { include: { tag: true } },
        sows: {
          orderBy: { updatedAt: "desc" },
          include: { _count: { select: { documents: true } } },
        },
        _count: { select: { sows: true } },
      },
    }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!project) notFound();

  return (
    <ProjectDetail
      project={{
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        clientId: project.clientId,
        clientName: project.client?.name ?? null,
        tags: project.tags.map((t) => t.tag.name),
        sowCount: project._count.sows,
        sows: project.sows.map((s) => ({
          id: s.id,
          name: s.name,
          status: s.status,
          version: s.version,
          updatedAt: s.updatedAt.toISOString(),
          documentCount: s._count.documents,
        })),
      }}
      clients={clients}
    />
  );
}
