import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      client: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
      _count: { select: { sows: true } },
    },
  });

  return NextResponse.json(
    projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      status: p.status,
      clientId: p.clientId,
      clientName: p.client?.name ?? null,
      tags: p.tags.map((t) => t.tag),
      sowCount: p._count.sows,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }))
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description =
    typeof body?.description === "string" ? body.description.trim() : "";
  const status = typeof body?.status === "string" ? body.status : "Active";
  const clientId = typeof body?.clientId === "string" && body.clientId ? body.clientId : null;
  const tagNames: string[] = Array.isArray(body?.tags)
    ? body.tags.filter((t: unknown) => typeof t === "string").map((t: string) => t.trim()).filter(Boolean)
    : [];

  if (!name) {
    return NextResponse.json({ error: "Project name is required" }, { status: 400 });
  }

  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 400 });
    }
  }

  const project = await prisma.project.create({
    data: { name, description, status, clientId },
  });

  for (const tagName of tagNames) {
    const tag = await prisma.tag.upsert({
      where: { name: tagName },
      create: { name: tagName },
      update: {},
    });
    await prisma.projectTag.create({
      data: { projectId: project.id, tagId: tag.id },
    });
  }

  await logActivity("project", project.id, "created", { name });
  return NextResponse.json(project, { status: 201 });
}
