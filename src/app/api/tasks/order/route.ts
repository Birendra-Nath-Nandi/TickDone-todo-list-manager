import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { orderSchema } from "@/lib/validation";

export async function PUT(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const { ids } = await jsonBody(request, orderSchema);

    const tasks = await prisma.task.findMany({
      where: { userId: user.id },
      select: { id: true },
    });
    const owned = new Set(tasks.map((task) => task.id));
    const unique = new Set(ids);

    if (
      unique.size !== ids.length ||
      ids.length !== owned.size ||
      ids.some((id) => !owned.has(id))
    ) {
      throw new ApiError(409, "The task list changed. Refresh and try again.");
    }

    await prisma.$transaction(
      ids.map((id, position) =>
        prisma.task.update({ where: { id }, data: { position } }),
      ),
    );

    return json({ ok: true });
  });
}
