import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const items = await prisma.deliverable.findMany({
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

  const deliverable = await prisma.deliverable.create({
    data: {
      sowId,
      title,
      description: typeof body?.description === "string" ? body.description : "",
      status: typeof body?.status === "string" ? body.status : "Pending",
      dueDate: typeof body?.dueDate === "string" ? body.dueDate : "",
    },
  });

  await logActivity("sow", sowId, "deliverable_created", {
    deliverableId: deliverable.id,
    title,
  });
  return NextResponse.json(deliverable, { status: 201 });
}
