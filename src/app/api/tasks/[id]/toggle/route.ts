import type { NextRequest } from "next/server";
import { assertSameOrigin, handle, json } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toTask } from "@/lib/serialize";
import { findTaskForUser, taskInclude } from "@/lib/task-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const { id } = await context.params;
    const existing = await findTaskForUser(user.id, id);
    const completed = !existing.completed;

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: {
        completed,
        completedAt: completed ? new Date() : null,
      },
      include: taskInclude,
    });

    return json({ task: toTask(task) });
  });
}
