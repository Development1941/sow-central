import { ProjectDashboard } from "@/components/ProjectDashboard";
import { databaseConnectionHint } from "@/lib/db-hints";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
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
  } catch (error) {
    console.error("[SOW] Dashboard load failed:", error);
    const hint =
      databaseConnectionHint(error) ??
      "A server error occurred while loading projects. Check Vercel deployment logs for details.";

    return <ProjectDashboard projects={[]} dbError={hint} />;
  }
}
