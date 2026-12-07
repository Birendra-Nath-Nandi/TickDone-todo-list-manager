import type { NextRequest } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toTask } from "@/lib/serialize";
import {
  ensureLabels,
  ensureProject,
  findTaskForUser,
  resolveDue,
  subTaskCreates,
  taskInclude,
} from "@/lib/task-service";
import { taskUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const { id } = await context.params;
    const existing = await findTaskForUser(user.id, id);
    const input = await jsonBody(request, taskUpdateSchema);

    const data: Prisma.TaskUpdateInput = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.notes !== undefined) data.notes = input.notes;
    if (input.priority !== undefined) data.priority = input.priority;

    const due = resolveDue(
      input.dueAt,
      input.dueHasTime,
      existing.dueHasTime,
    );
    if (due !== undefined) {
      data.dueAt = due.dueAt;
      data.dueHasTime = due.dueHasTime;
    }

    if (input.projectId !== undefined) {
      const projectId = await ensureProject(user.id, input.projectId);
      data.project = projectId
        ? { connect: { id: projectId } }
        : { disconnect: true };
    }

    if (input.labelIds !== undefined) {
      const labelIds = await ensureLabels(user.id, input.labelIds);
      data.labels = { set: labelIds.map((labelId) => ({ id: labelId })) };
    }

    if (input.subTasks !== undefined) {
      data.subTasks = {
        deleteMany: {},
        ...subTaskCreates(input.subTasks),
      };
    }

    const task = await prisma.task.update({
      where: { id: existing.id },
      data,
      include: taskInclude,
    });

    return json({ task: toTask(task) });
  });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const { id } = await context.params;
    const existing = await findTaskForUser(user.id, id);

    await prisma.task.delete({ where: { id: existing.id } });
    return json({ ok: true });
  });
}
