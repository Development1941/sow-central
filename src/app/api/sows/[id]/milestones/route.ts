import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const items = await prisma.milestone.findMany({
    where: { sowId },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(items);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const sow = await prisma.sow.findUnique({ where: { id: sowId } });
  if (!sow) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const milestone = await prisma.milestone.create({
    data: {
      sowId,
      title,
      dueDate: typeof body?.dueDate === "string" ? body.dueDate : "",
      status: typeof body?.status === "string" ? body.status : "Pending",
      notes: typeof body?.notes === "string" ? body.notes : "",
    },
  });

  await logActivity("sow", sowId, "milestone_created", {
    milestoneId: milestone.id,
    title,
  });
  return NextResponse.json(milestone, { status: 201 });
}
