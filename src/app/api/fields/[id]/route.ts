import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const data: { label?: string; value?: string; sortOrder?: number } = {};

  if (typeof body?.label === "string") {
    const label = body.label.trim();
    if (!label) {
      return NextResponse.json({ error: "Label cannot be empty" }, { status: 400 });
    }
    data.label = label;
  }
  if (typeof body?.value === "string") data.value = body.value;
  if (typeof body?.sortOrder === "number") data.sortOrder = body.sortOrder;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const field = await prisma.sowCustomField.update({ where: { id }, data });
    await logActivity("sow", field.sowId, "field_updated", { fieldId: id, ...data });
    return NextResponse.json(field);
  } catch {
    return NextResponse.json({ error: "Field not found" }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    const field = await prisma.sowCustomField.delete({ where: { id } });
    await logActivity("sow", field.sowId, "field_deleted", { fieldId: id });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Field not found" }, { status: 404 });
  }
}
