import { handle, json } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { taskInclude } from "@/lib/task-service";
import { toLabel, toProject, toTask } from "@/lib/serialize";

export async function GET() {
  return handle(async () => {
    const user = await requireSessionUser();

    const [projects, labels, tasks] = await Promise.all([
      prisma.project.findMany({
        where: { userId: user.id },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      }),
      prisma.label.findMany({
        where: { userId: user.id },
        orderBy: { name: "asc" },
      }),
      prisma.task.findMany({
        where: { userId: user.id },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        include: taskInclude,
      }),
    ]);

    return json({
      user,
      projects: projects.map(toProject),
      labels: labels.map(toLabel),
      tasks: tasks.map(toTask),
    });
  });
}
