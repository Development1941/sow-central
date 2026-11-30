import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const entityType = searchParams.get("entityType");
  const entityId = searchParams.get("entityId");
  const limit = Math.min(Number(searchParams.get("limit") || 50), 200);

  const where =
    entityType && entityId
      ? { entityType, entityId }
      : entityType
        ? { entityType }
        : {};

  const events = await prisma.activityEvent.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json(
    events.map((e) => ({
      ...e,
      detail: (() => {
        try {
          return JSON.parse(e.detail);
        } catch {
          return {};
        }
      })(),
    }))
  );
}
