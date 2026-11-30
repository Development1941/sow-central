import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { removeUpload } from "@/lib/uploads";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      tags: { include: { tag: true } },
      sows: {
        orderBy: { updatedAt: "desc" },
        include: {
          _count: { select: { documents: true } },
        },
      },
      _count: { select: { sows: true } },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...project,
    tags: project.tags.map((t) => t.tag),
    sowCount: project._count.sows,
    sows: project.sows.map((s) => ({
      ...s,
      documentCount: s._count.documents,
    })),
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);

  const data: {
    name?: string;
    description?: string;
    status?: string;
    clientId?: string | null;
  } = {};

  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (!name) {
      return NextResponse.json({ error: "Project name cannot be empty" }, { status: 400 });
    }
    data.name = name;
  }
  if (typeof body?.description === "string") {
    data.description = body.description.trim();
  }
  if (typeof body?.status === "string") {
    data.status = body.status;
  }
  if (body && "clientId" in body) {
    data.clientId =
      typeof body.clientId === "string" && body.clientId ? body.clientId : null;
  }

  if (Object.keys(data).length === 0 && !Array.isArray(body?.tags)) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    if (Object.keys(data).length > 0) {
      await prisma.project.update({ where: { id }, data });
    }

    if (Array.isArray(body?.tags)) {
      const tagNames = body.tags
        .filter((t: unknown) => typeof t === "string")
        .map((t: string) => t.trim())
        .filter(Boolean);

      await prisma.projectTag.deleteMany({ where: { projectId: id } });
      for (const tagName of tagNames) {
        const tag = await prisma.tag.upsert({
          where: { name: tagName },
          create: { name: tagName },
          update: {},
        });
        await prisma.projectTag.create({
          data: { projectId: id, tagId: tag.id },
        });
      }
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        client: true,
        tags: { include: { tag: true } },
      },
    });

    await logActivity("project", id, "updated", data);
    return NextResponse.json({
      ...project,
      tags: project?.tags.map((t) => t.tag) ?? [],
    });
  } catch {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const docs = await prisma.sowDocument.findMany({
    where: { sow: { projectId: id } },
    select: { filePath: true },
  });

  try {
    await prisma.project.delete({ where: { id } });
  } catch {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  await Promise.all(docs.map((d) => removeUpload(d.filePath)));
  await logActivity("project", id, "deleted");
  return NextResponse.json({ ok: true });
}
