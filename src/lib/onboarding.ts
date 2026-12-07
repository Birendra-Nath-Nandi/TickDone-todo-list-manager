import { addDays } from "date-fns";
import { prisma } from "./db";

function due(daysFromNow: number, hour?: number) {
  const date = addDays(new Date(), daysFromNow);
  date.setHours(hour ?? 0, 0, 0, 0);
  return date;
}

export async function createStarterContent(userId: string) {
  const personal = await prisma.project.create({
    data: { name: "Personal", color: "#D7FF3F", emoji: "🌱", position: 0, userId },
  });
  const work = await prisma.project.create({
    data: { name: "Work", color: "#8BB8FF", emoji: "💼", position: 1, userId },
  });
  const learning = await prisma.project.create({
    data: { name: "Learning", color: "#C4A2FF", emoji: "📚", position: 2, userId },
  });

  const focus = await prisma.label.create({
    data: { name: "focus", color: "#D7FF3F", userId },
  });
  const errand = await prisma.label.create({
    data: { name: "errand", color: "#FF9F7A", userId },
  });
  const deepWork = await prisma.label.create({
    data: { name: "deep work", color: "#8BB8FF", userId },
  });
  const reading = await prisma.label.create({
    data: { name: "reading", color: "#C4A2FF", userId },
  });

  await prisma.task.create({
    data: {
      title: "Take TickDone for a spin",
      notes:
        "This little list is all yours. Check something off, open a task to add details, or press ⌘K to jump anywhere.",
      priority: 3,
      dueAt: due(0),
      position: 0,
      userId,
      projectId: personal.id,
      labels: { connect: [{ id: focus.id }] },
      subTasks: {
        create: [
          { title: "Create a project that fits your life", completed: true, position: 0 },
          { title: "Add a task in plain language", completed: false, position: 1 },
          { title: "Try the keyboard shortcuts", completed: false, position: 2 },
        ],
      },
    },
  });

  await prisma.task.create({
    data: {
      title: "Plan your week",
      notes:
        "Start with the two or three things that would make this week feel like a win. Everything else can wait.",
      priority: 2,
      dueAt: due(1, 10),
      dueHasTime: true,
      position: 1,
      userId,
      projectId: work.id,
      labels: { connect: [{ id: focus.id }, { id: deepWork.id }] },
    },
  });

  await prisma.task.create({
    data: {
      title: "Pick up a few groceries",
      priority: 1,
      dueAt: due(0),
      position: 2,
      userId,
      projectId: personal.id,
      labels: { connect: [{ id: errand.id }] },
    },
  });

  await prisma.task.create({
    data: {
      title: "Read 20 pages",
      notes: "Small and repeatable. Twenty pages beats a heroic Sunday every time.",
      priority: 1,
      dueAt: due(2),
      position: 3,
      userId,
      projectId: learning.id,
      labels: { connect: [{ id: reading.id }] },
    },
  });

  await prisma.task.create({
    data: {
      title: "Set up my workspace",
      priority: 0,
      completed: true,
      completedAt: new Date(),
      position: 4,
      userId,
      projectId: personal.id,
    },
  });

  await prisma.session.deleteMany({
    where: { userId, expiresAt: { lt: new Date() } },
  });

  return { personalId: personal.id, workId: work.id, learningId: learning.id };
}
