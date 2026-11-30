import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { saveUpload } from "@/lib/uploads";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const sow = await prisma.sow.findUnique({ where: { id: sowId } });
  if (!sow) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  const documents = await prisma.sowDocument.findMany({
    where: { sowId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(documents);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id: sowId } = await params;
  const sow = await prisma.sow.findUnique({ where: { id: sowId } });
  if (!sow) {
    return NextResponse.json({ error: "SOW not found" }, { status: 404 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  const label = typeof form.get("label") === "string" ? String(form.get("label")).trim() : "";

  try {
    const saved = await saveUpload(file);
    const doc = await prisma.sowDocument.create({
      data: {
        sowId,
        fileName: saved.fileName,
        filePath: saved.filePath,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        label,
      },
    });
    await logActivity("sow", sowId, "document_uploaded", {
      documentId: doc.id,
      fileName: doc.fileName,
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
