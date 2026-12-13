import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const fields = await prisma.sowCustomField.findMany({
    where: { sowId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(fields);
}

/** Replace all custom fields for a SOW with the provided array. */
export async function PUT(request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const sow = await prisma.sow.findUnique({ where: { id: sowId } });
  if (!sow) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const rawItems: unknown[] | null = Array.isArray(body?.fields)
    ? body.fields
    : Array.isArray(body)
      ? body
      : null;
  if (!rawItems) {
    return NextResponse.json({ error: "fields array is required" }, { status: 400 });
  }

  type FieldInput = { label: string; value?: string; id?: string };
  const cleaned = rawItems
    .filter(
      (f: unknown): f is FieldInput =>
        typeof f === "object" &&
        f !== null &&
        typeof (f as { label?: unknown }).label === "string"
    )
    .map((f: FieldInput, i: number) => ({
      label: f.label.trim() || "Field",
      value: typeof f.value === "string" ? f.value : "",
      sortOrder: i,
    }));

  await prisma.$transaction([
    prisma.sowCustomField.deleteMany({ where: { sowId } }),
    prisma.sowCustomField.createMany({
      data: cleaned.map((f: { label: string; value: string; sortOrder: number }) => ({
        sowId,
        ...f,
      })),
    }),
  ]);

  const fields = await prisma.sowCustomField.findMany({
    where: { sowId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  await logActivity("sow", sowId, "fields_updated", { count: fields.length });
  return NextResponse.json(fields);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const sow = await prisma.sow.findUnique({ where: { id: sowId } });
  if (!sow) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const label = typeof body?.label === "string" ? body.label.trim() : "";
  if (!label) {
    return NextResponse.json({ error: "Label is required" }, { status: 400 });
  }

  const max = await prisma.sowCustomField.aggregate({
    where: { sowId },
    _max: { sortOrder: true },
  });

  const field = await prisma.sowCustomField.create({
    data: {
      sowId,
      label,
      value: typeof body?.value === "string" ? body.value : "",
      sortOrder: (max._max.sortOrder ?? -1) + 1,
    },
  });

  await logActivity("sow", sowId, "field_added", { fieldId: field.id, label });
  return NextResponse.json(field, { status: 201 });
}
