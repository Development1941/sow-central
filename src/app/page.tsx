import { prisma } from "@/lib/prisma";
import { ProjectDashboard } from "@/components/ProjectDashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      client: { select: { name: true } },
      _count: { select: { sows: true } },
    },
  });

  return (
    <ProjectDashboard
      projects={projects.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        status: p.status,
        clientName: p.client?.name ?? null,
        sowCount: p._count.sows,
        updatedAt: p.updatedAt.toISOString(),
      }))}
    />
  );
}
