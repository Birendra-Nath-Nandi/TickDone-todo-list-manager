import type { Prisma } from "@/generated/prisma/client";
import type { Label, Project, SubTask, Task, User } from "./types";

export type TaskRecord = Prisma.TaskGetPayload<{
  include: { labels: true; subTasks: true };
}>;

const iso = (date: Date | null) => (date ? date.toISOString() : null);

export function toUser(user: {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  createdAt: Date;
}): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarColor: user.avatarColor,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toProject(project: {
  id: string;
  name: string;
  color: string;
  emoji: string | null;
  position: number;
  createdAt: Date;
}): Project {
  return {
    id: project.id,
    name: project.name,
    color: project.color,
    emoji: project.emoji,
    position: project.position,
    createdAt: project.createdAt.toISOString(),
  };
}

export function toLabel(label: {
  id: string;
  name: string;
  color: string;
}): Label {
  return { id: label.id, name: label.name, color: label.color };
}

export function toSubTask(subTask: {
  id: string;
  title: string;
  completed: boolean;
  position: number;
}): SubTask {
  return {
    id: subTask.id,
    title: subTask.title,
    completed: subTask.completed,
    position: subTask.position,
  };
}

export function toTask(task: TaskRecord): Task {
  return {
    id: task.id,
    title: task.title,
    notes: task.notes,
    priority: task.priority as Task["priority"],
    completed: task.completed,
    completedAt: iso(task.completedAt),
    dueAt: iso(task.dueAt),
    dueHasTime: task.dueHasTime,
    position: task.position,
    projectId: task.projectId,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    labels: task.labels.map(toLabel),
    subTasks: [...task.subTasks]
      .sort((a, b) => a.position - b.position)
      .map(toSubTask),
  };
}
