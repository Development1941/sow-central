import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const data: {
    title?: string;
    description?: string;
    status?: string;
    dueDate?: string;
  } = {};

  if (typeof body?.title === "string") {
    const title = body.title.trim();
    if (!title) {
      return NextResponse.json({ error: "Title cannot be empty" }, { status: 400 });
    }
    data.title = title;
  }
  if (typeof body?.description === "string") data.description = body.description;
  if (typeof body?.status === "string") data.status = body.status;
  if (typeof body?.dueDate === "string") data.dueDate = body.dueDate;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const deliverable = await prisma.deliverable.update({ where: { id }, data });
    await logActivity("sow", deliverable.sowId, "deliverable_updated", {
      deliverableId: id,
      ...data,
    });
    return NextResponse.json(deliverable);
  } catch {
    return NextResponse.json({ error: "Deliverable not found" }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    const deliverable = await prisma.deliverable.delete({ where: { id } });
    await logActivity("sow", deliverable.sowId, "deliverable_deleted", {
      deliverableId: id,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Deliverable not found" }, { status: 404 });
  }
}
