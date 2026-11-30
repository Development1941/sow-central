import { prisma } from "@/lib/prisma";

export async function logActivity(
  entityType: string,
  entityId: string,
  action: string,
  detail: Record<string, unknown> = {}
) {
  try {
    await prisma.activityEvent.create({
      data: {
        entityType,
        entityId,
        action,
        detail: JSON.stringify(detail),
      },
    });
  } catch {
    // Activity is best-effort; never block the main mutation
  }
}
