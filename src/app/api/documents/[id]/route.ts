import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { removeUpload } from "@/lib/uploads";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const doc = await prisma.sowDocument.findUnique({ where: { id } });
  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  return NextResponse.json(doc);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const doc = await prisma.sowDocument.findUnique({ where: { id } });
  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  await prisma.sowDocument.delete({ where: { id } });
  await removeUpload(doc.filePath);
  await logActivity("sow", doc.sowId, "document_deleted", {
    documentId: id,
    fileName: doc.fileName,
  });
  return NextResponse.json({ ok: true });
}
