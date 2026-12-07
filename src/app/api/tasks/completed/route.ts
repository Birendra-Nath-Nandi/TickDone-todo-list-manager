import type { NextRequest } from "next/server";
import { assertSameOrigin, handle, json } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function DELETE(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const result = await prisma.task.deleteMany({
      where: { userId: user.id, completed: true },
    });
    return json({ ok: true, count: result.count });
  });
}
