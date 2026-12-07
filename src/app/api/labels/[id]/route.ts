import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, handle, json } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const { id } = await context.params;

    const label = await prisma.label.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!label) throw new ApiError(404, "That label could not be found.");

    await prisma.label.delete({ where: { id: label.id } });
    return json({ ok: true });
  });
}
