import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

/** Opens the newest document for this SOW via the local file API (same origin). */
export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const latest = await prisma.sowDocument.findFirst({
    where: { sowId: id },
    orderBy: { createdAt: "desc" },
  });

  if (!latest) {
    return NextResponse.json({ error: "No file attached" }, { status: 404 });
  }

  const target = new URL(`/api/documents/${latest.id}/file`, request.url);
  if (request.nextUrl.searchParams.get("download") === "1") {
    target.searchParams.set("download", "1");
  }

  return NextResponse.redirect(target);
}
