import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id: clientId } = await params;
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const contacts = await prisma.contact.findMany({
    where: { clientId },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(contacts);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id: clientId } = await params;
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Contact name is required" }, { status: 400 });
  }

  const contact = await prisma.contact.create({
    data: {
      clientId,
      name,
      email: typeof body?.email === "string" ? body.email.trim() : "",
      phone: typeof body?.phone === "string" ? body.phone.trim() : "",
      role: typeof body?.role === "string" ? body.role.trim() : "",
    },
  });

  await logActivity("contact", contact.id, "created", { clientId, name });
  return NextResponse.json(contact, { status: 201 });
}
