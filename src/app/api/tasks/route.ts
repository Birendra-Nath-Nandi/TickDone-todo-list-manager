import type { NextRequest } from "next/server";
import { assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toTask } from "@/lib/serialize";
import {
  ensureLabels,
  ensureProject,
  nextTaskPosition,
  resolveDue,
  subTaskCreates,
  taskInclude,
} from "@/lib/task-service";
import { taskCreateSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const data = await jsonBody(request, taskCreateSchema);

    const projectId = await ensureProject(user.id, data.projectId ?? null);
    const labelIds = await ensureLabels(user.id, data.labelIds ?? []);
    const due = resolveDue(data.dueAt, data.dueHasTime);
    const position = await nextTaskPosition(user.id);

    const task = await prisma.task.create({
      data: {
        title: data.title,
        notes: data.notes ?? "",
        priority: data.priority ?? 0,
        dueAt: due?.dueAt ?? null,
        dueHasTime: due?.dueHasTime ?? false,
        position,
        user: { connect: { id: user.id } },
        project: projectId ? { connect: { id: projectId } } : undefined,
        labels: labelIds.length
          ? { connect: labelIds.map((id) => ({ id })) }
          : undefined,
        subTasks: subTaskCreates(data.subTasks),
      },
      include: taskInclude,
    });

    return json({ task: toTask(task) }, 201);
  });
}
