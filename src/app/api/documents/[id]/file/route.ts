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
    const wantsDownload = request.nextUrl.searchParams.get("download") === "1";

    if (wantsDownload) {
      const remote = await fetch(url);
      if (!remote.ok) {
        return NextResponse.json({ error: "File not found in storage" }, { status: 404 });
      }
      const buffer = Buffer.from(await remote.arrayBuffer());
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": remote.headers.get("content-type") || doc.mimeType,
          "Content-Disposition": `attachment; filename="${doc.fileName.replace(/"/g, "")}"`,
        },
      });
    }

    return NextResponse.redirect(url);
  } catch {
    return NextResponse.json({ error: "File not found in storage" }, { status: 404 });
  }
}
