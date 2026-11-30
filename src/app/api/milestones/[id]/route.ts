import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const data: {
    title?: string;
    dueDate?: string;
    status?: string;
    notes?: string;
  } = {};

  if (typeof body?.title === "string") {
    const title = body.title.trim();
    if (!title) {
      return NextResponse.json({ error: "Title cannot be empty" }, { status: 400 });
    }
    data.title = title;
  }
  if (typeof body?.dueDate === "string") data.dueDate = body.dueDate;
  if (typeof body?.status === "string") data.status = body.status;
  if (typeof body?.notes === "string") data.notes = body.notes;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const milestone = await prisma.milestone.update({ where: { id }, data });
    await logActivity("sow", milestone.sowId, "milestone_updated", {
      milestoneId: id,
      ...data,
    });
    return NextResponse.json(milestone);
  } catch {
    return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    const milestone = await prisma.milestone.delete({ where: { id } });
    await logActivity("sow", milestone.sowId, "milestone_deleted", {
      milestoneId: id,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
  }
}
