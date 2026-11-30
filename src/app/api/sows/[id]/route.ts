import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { removeUpload } from "@/lib/uploads";

type Params = { params: Promise<{ id: string }> };

async function loadSow(id: string) {
  return prisma.sow.findUnique({
    where: { id },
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
}

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const sow = await loadSow(id);

  if (!sow) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...sow,
    tags: sow.tags.map((t) => t.tag),
    customFields: sow.fields,
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const existing = await prisma.sow.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const update: {
    name?: string;
    description?: string;
    status?: string;
    version?: string;
    value?: string;
    currency?: string;
    startDate?: string;
    endDate?: string;
    notes?: string;
  } = {};

  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) {
      return NextResponse.json({ error: "SOW name cannot be empty" }, { status: 400 });
    }
    update.name = name;
  }
  if (typeof body.description === "string") update.description = body.description;
  if (typeof body.status === "string") update.status = body.status;
  if (typeof body.version === "string") update.version = body.version;
  if (typeof body.value === "string") update.value = body.value;
  if (typeof body.currency === "string") update.currency = body.currency;
  if (typeof body.startDate === "string") update.startDate = body.startDate;
  if (typeof body.endDate === "string") update.endDate = body.endDate;
  if (typeof body.notes === "string") update.notes = body.notes;

  if (Object.keys(update).length > 0) {
    await prisma.sow.update({ where: { id }, data: update });
  }

  if (Array.isArray(body.tags)) {
    const tagNames = body.tags
      .filter((t: unknown) => typeof t === "string")
      .map((t: string) => t.trim())
      .filter(Boolean);
    await prisma.sowTag.deleteMany({ where: { sowId: id } });
    for (const tagName of tagNames) {
      const tag = await prisma.tag.upsert({
        where: { name: tagName },
        create: { name: tagName },
        update: {},
      });
      await prisma.sowTag.create({ data: { sowId: id, tagId: tag.id } });
    }
  }

  if (Array.isArray(body.customFields) || Array.isArray(body.fields)) {
    const items = (body.customFields || body.fields) as Array<{
      label?: string;
      value?: string;
    }>;
    const cleaned = items
      .filter((f) => f && typeof f.label === "string")
      .map((f, i) => ({
        sowId: id,
        label: (f.label || "Field").trim() || "Field",
        value: typeof f.value === "string" ? f.value : "",
        sortOrder: i,
      }));
    await prisma.$transaction([
      prisma.sowCustomField.deleteMany({ where: { sowId: id } }),
      prisma.sowCustomField.createMany({ data: cleaned }),
    ]);
  }

  await logActivity("sow", id, "updated", update);
  const sow = await loadSow(id);
  return NextResponse.json({
    ...sow,
    tags: sow?.tags.map((t) => t.tag) ?? [],
    customFields: sow?.fields ?? [],
  });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const sow = await prisma.sow.findUnique({
    where: { id },
    include: { documents: true },
  });
  if (!sow) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  await prisma.sow.delete({ where: { id } });
  await Promise.all(sow.documents.map((d) => removeUpload(d.filePath)));
  await logActivity("sow", id, "deleted");
  return NextResponse.json({ ok: true });
}
