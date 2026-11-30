import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const data: { name?: string; email?: string; phone?: string; role?: string } = {};

  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (!name) {
      return NextResponse.json({ error: "Contact name cannot be empty" }, { status: 400 });
    }
    data.name = name;
  }
  if (typeof body?.email === "string") data.email = body.email.trim();
  if (typeof body?.phone === "string") data.phone = body.phone.trim();
  if (typeof body?.role === "string") data.role = body.role.trim();

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const contact = await prisma.contact.update({ where: { id }, data });
    await logActivity("contact", id, "updated", data);
    return NextResponse.json(contact);
  } catch {
    return NextResponse.json({ error: "Contact not found" }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    await prisma.contact.delete({ where: { id } });
    await logActivity("contact", id, "deleted");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Contact not found" }, { status: 404 });
  }
}
