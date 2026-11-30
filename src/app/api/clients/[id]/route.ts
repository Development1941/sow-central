import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      contacts: { orderBy: { name: "asc" } },
      projects: {
        orderBy: { updatedAt: "desc" },
        include: { _count: { select: { sows: true } } },
      },
    },
  });

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  return NextResponse.json(client);
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const data: { name?: string; website?: string; notes?: string } = {};

  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (!name) {
      return NextResponse.json({ error: "Client name cannot be empty" }, { status: 400 });
    }
    data.name = name;
  }
  if (typeof body?.website === "string") data.website = body.website.trim();
  if (typeof body?.notes === "string") data.notes = body.notes.trim();

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const client = await prisma.client.update({ where: { id }, data });
    await logActivity("client", id, "updated", data);
    return NextResponse.json(client);
  } catch {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    await prisma.client.delete({ where: { id } });
    await logActivity("client", id, "deleted");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }
}
