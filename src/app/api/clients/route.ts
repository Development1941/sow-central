import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { ensureFixedClients } from "@/lib/clients";
import { CLIENT_OPTIONS } from "@/lib/types";

export async function GET() {
  await ensureFixedClients();

  const clients = await prisma.client.findMany({
    where: { name: { in: [...CLIENT_OPTIONS] } },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { projects: true, contacts: true } },
    },
  });

  return NextResponse.json(
    clients.map((c) => ({
      id: c.id,
      name: c.name,
      website: c.website,
      notes: c.notes,
      projectCount: c._count.projects,
      contactCount: c._count.contacts,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }))
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Client name is required" }, { status: 400 });
  }

  const client = await prisma.client.create({
    data: {
      name,
      website: typeof body?.website === "string" ? body.website.trim() : "",
      notes: typeof body?.notes === "string" ? body.notes.trim() : "",
    },
  });

  await logActivity("client", client.id, "created", { name: client.name });
  return NextResponse.json(client, { status: 201 });
}
