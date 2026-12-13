import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUploadSignedUrl } from "@/lib/uploads";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const doc = await prisma.sowDocument.findUnique({ where: { id } });

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  try {
    const url = await getUploadSignedUrl(doc.filePath, 60 * 60);
    const remote = await fetch(url);

    if (!remote.ok) {
      return NextResponse.json({ error: "File not found in storage" }, { status: 404 });
    }

    const buffer = Buffer.from(await remote.arrayBuffer());
    const wantsDownload = request.nextUrl.searchParams.get("download") === "1";
    const contentType =
      remote.headers.get("content-type") || doc.mimeType || "application/octet-stream";
    const safeName = doc.fileName.replace(/"/g, "");

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.length),
        "Content-Disposition": wantsDownload
          ? `attachment; filename="${safeName}"`
          : `inline; filename="${safeName}"`,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found in storage" }, { status: 404 });
  }
}
