import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id: projectId } = await params;
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "SOW name is required" }, { status: 400 });
  }

  const sow = await prisma.sow.create({
    data: {
      projectId,
      name,
      description: typeof body?.description === "string" ? body.description.trim() : "",
      status: typeof body?.status === "string" ? body.status : "Draft",
      version: typeof body?.version === "string" ? body.version : "1.0",
      value: typeof body?.value === "string" ? body.value : "",
      currency: typeof body?.currency === "string" ? body.currency : "USD",
      startDate: typeof body?.startDate === "string" ? body.startDate : "",
      endDate: typeof body?.endDate === "string" ? body.endDate : "",
      notes: typeof body?.notes === "string" ? body.notes : "",
    },
  });

  await logActivity("sow", sow.id, "created", { projectId, name });
  return NextResponse.json(sow, { status: 201 });
}
