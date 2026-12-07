import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import { ApiError } from "./api";

export const taskInclude = {
  labels: true,
  subTasks: { orderBy: { position: "asc" } },
} satisfies Prisma.TaskInclude;

export async function findTaskForUser(userId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: taskInclude,
  });
  if (!task) throw new ApiError(404, "That task could not be found.");
  return task;
}

export async function ensureProject(userId: string, projectId: string | null) {
  if (!projectId) return null;
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true },
  });
  if (!project) {
    throw new ApiError(422, "That project no longer exists.");
  }
  return project.id;
}

export async function ensureLabels(userId: string, labelIds: string[]) {
  const unique = [...new Set(labelIds)];
  if (unique.length === 0) return [];
  const labels = await prisma.label.findMany({
    where: { userId, id: { in: unique } },
    select: { id: true },
  });
  if (labels.length !== unique.length) {
    throw new ApiError(422, "One of those labels no longer exists.");
  }
  return unique;
}

export function resolveDue(
  dueAt: string | null | undefined,
  dueHasTime: boolean | undefined,
  currentHasTime = false,
) {
  if (dueAt === undefined) return undefined;
  if (dueAt === null) return { dueAt: null, dueHasTime: false };

  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(422, "Enter a valid due date.");
  }

  return { dueAt: date, dueHasTime: dueHasTime ?? currentHasTime };
}

export async function nextTaskPosition(userId: string) {
  const last = await prisma.task.findFirst({
    where: { userId },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  return (last?.position ?? -1) + 1;
}

export function subTaskCreates(
  subTasks: { title: string; completed?: boolean }[] | undefined,
) {
  if (!subTasks?.length) return undefined;
  return {
    create: subTasks.map((subTask, index) => ({
      title: subTask.title,
      completed: subTask.completed ?? false,
      position: index,
    })),
  };
}
