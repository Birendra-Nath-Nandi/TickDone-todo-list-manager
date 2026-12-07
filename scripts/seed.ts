import "dotenv/config";
import { addDays, setHours, setMinutes, startOfDay } from "date-fns";
import { prisma } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/lib/constants";

function at(dayOffset: number, hour = 0, minute = 0) {
  const base = startOfDay(addDays(new Date(), dayOffset));
  return setMinutes(setHours(base, hour), minute);
}

type SeedTask = {
  title: string;
  notes?: string;
  priority?: number;
  completed?: boolean;
  completedDaysAgo?: number;
  dueOffset?: number;
  dueHour?: number;
  dueMinute?: number;
  dueHasTime?: boolean;
  projectId?: string;
  labels?: string[];
  subTasks?: { title: string; completed?: boolean }[];
};

async function main() {
  console.log("Clearing demo account…");
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });

  const user = await prisma.user.create({
    data: {
      name: "Alex Rivera",
      email: DEMO_EMAIL,
      passwordHash: hashPassword(DEMO_PASSWORD),
      avatarColor: "#D7FF3F",
    },
  });

  const [personal, work, studio, learning] = await Promise.all([
    prisma.project.create({
      data: {
        name: "Personal",
        color: "#D7FF3F",
        emoji: "🌱",
        position: 0,
        userId: user.id,
      },
    }),
    prisma.project.create({
      data: {
        name: "Work",
        color: "#8BB8FF",
        emoji: "💼",
        position: 1,
        userId: user.id,
      },
    }),
    prisma.project.create({
      data: {
        name: "Studio",
        color: "#FF9F7A",
        emoji: "🎨",
        position: 2,
        userId: user.id,
      },
    }),
    prisma.project.create({
      data: {
        name: "Learning",
        color: "#C5A8FF",
        emoji: "📚",
        position: 3,
        userId: user.id,
      },
    }),
  ]);

  const labelSpecs = [
    { name: "design", color: "#FF9F7A" },
    { name: "deep work", color: "#8BB8FF" },
    { name: "errand", color: "#D7FF3F" },
    { name: "health", color: "#7EE787" },
    { name: "reading", color: "#C5A8FF" },
    { name: "urgent", color: "#FF6B5E" },
  ];
  const labelIds = new Map<string, string>();
  for (const label of labelSpecs) {
    const created = await prisma.label.create({
      data: { ...label, userId: user.id },
    });
    labelIds.set(created.name, created.id);
  }

  const tasks: SeedTask[] = [
    {
      title: "Ship the v2 landing page",
      notes:
        "Tighten the hero, make the demo CTA impossible to miss, and give the page one last pass on mobile.",
      priority: 3,
      dueOffset: 0,
      dueHour: 17,
      dueHasTime: true,
      projectId: work.id,
      labels: ["design", "deep work"],
      subTasks: [
        { title: "Polish hero + nav", completed: true },
        { title: "Add app preview section", completed: true },
        { title: "Write footer copy", completed: false },
        { title: "Check mobile breakpoints", completed: false },
      ],
    },
    {
      title: "Review pull requests",
      notes: "Three open PRs. Leave kind, specific comments.",
      priority: 2,
      dueOffset: 0,
      projectId: work.id,
      labels: ["deep work"],
      subTasks: [
        { title: "Auth middleware cleanup", completed: true },
        { title: "Task ordering edge cases", completed: false },
      ],
    },
    {
      title: "Book dentist appointment",
      notes: "Ask about the evening slots.",
      priority: 1,
      dueOffset: -1,
      projectId: personal.id,
      labels: ["health"],
    },
    {
      title: "Pick up dry cleaning",
      priority: 0,
      dueOffset: 0,
      dueHour: 18,
      dueMinute: 30,
      dueHasTime: true,
      projectId: personal.id,
      labels: ["errand"],
    },
    {
      title: "Read 20 pages of The Creative Act",
      notes: "Phone in the other room. Tea nearby.",
      priority: 1,
      dueOffset: 0,
      projectId: learning.id,
      labels: ["reading"],
    },
    {
      title: "Draft the Q1 roadmap",
      notes:
        "One page: the bet, the milestones, what we are deliberately not doing.",
      priority: 4,
      dueOffset: 1,
      dueHour: 10,
      dueHasTime: true,
      projectId: work.id,
      labels: ["deep work", "urgent"],
      subTasks: [
        { title: "Collect last quarter's numbers", completed: true },
        { title: "Draft three bets", completed: false },
        { title: "Share with the team", completed: false },
      ],
    },
    {
      title: "Call Mom",
      priority: 2,
      dueOffset: 1,
      dueHour: 19,
      dueHasTime: true,
      projectId: personal.id,
    },
    {
      title: "Grocery run",
      priority: 1,
      dueOffset: 1,
      projectId: personal.id,
      labels: ["errand"],
      subTasks: [
        { title: "Oat milk", completed: false },
        { title: "Lemons + garlic", completed: false },
        { title: "Coffee beans", completed: true },
      ],
    },
    {
      title: "Design review with the team",
      notes: "Bring the two directions, not five. Decide on one.",
      priority: 3,
      dueOffset: 3,
      dueHour: 14,
      dueHasTime: true,
      projectId: studio.id,
      labels: ["design"],
    },
    {
      title: "Renew gym membership",
      priority: 2,
      dueOffset: 5,
      projectId: personal.id,
      labels: ["health"],
    },
    {
      title: "Plan the weekend hike",
      notes: "Somewhere with a view and a bakery at the end.",
      priority: 0,
      dueOffset: 6,
      projectId: personal.id,
      subTasks: [
        { title: "Pick a trail", completed: true },
        { title: "Check the weather", completed: false },
        { title: "Pack snacks", completed: false },
      ],
    },
    {
      title: "Finish the TypeScript course",
      priority: 2,
      dueOffset: 10,
      projectId: learning.id,
      labels: ["reading", "deep work"],
    },
    {
      title: "Quarterly planning prep",
      priority: 3,
      dueOffset: 8,
      projectId: work.id,
      labels: ["deep work"],
    },
    {
      title: "Redesign the portfolio",
      notes: "Less case study, more point of view. Start with the type.",
      priority: 1,
      projectId: studio.id,
      labels: ["design"],
      subTasks: [
        { title: "Collect reference", completed: true },
        { title: "Sketch the new grid", completed: false },
      ],
    },
    {
      title: "Try the new coffee place",
      priority: 0,
      projectId: personal.id,
      labels: ["errand"],
    },
    {
      title: "Explore the command palette",
      notes: "Press ⌘K (or Ctrl K) and type a task, project, or view.",
      priority: 0,
      projectId: personal.id,
    },
    {
      title: "Morning run",
      completed: true,
      completedDaysAgo: 0,
      dueOffset: 0,
      dueHour: 7,
      dueHasTime: true,
      projectId: personal.id,
      labels: ["health"],
    },
    {
      title: "Stand-up notes",
      completed: true,
      completedDaysAgo: 0,
      projectId: work.id,
      labels: ["deep work"],
    },
    {
      title: "Clear the inbox",
      completed: true,
      completedDaysAgo: 1,
      projectId: work.id,
    },
    {
      title: "Water the plants",
      completed: true,
      completedDaysAgo: 1,
      projectId: personal.id,
    },
    {
      title: "Sketch onboarding flow",
      completed: true,
      completedDaysAgo: 2,
      projectId: studio.id,
      labels: ["design"],
    },
    {
      title: "Read chapter 4",
      completed: true,
      completedDaysAgo: 3,
      projectId: learning.id,
      labels: ["reading"],
    },
    {
      title: "Weekly review",
      completed: true,
      completedDaysAgo: 4,
      projectId: work.id,
    },
    {
      title: "Grocery run",
      completed: true,
      completedDaysAgo: 5,
      projectId: personal.id,
      labels: ["errand"],
    },
    {
      title: "Back up the laptop",
      completed: true,
      completedDaysAgo: 6,
      projectId: personal.id,
    },
  ];

  let position = 0;
  for (const task of tasks) {
    await prisma.task.create({
      data: {
        title: task.title,
        notes: task.notes ?? "",
        priority: task.priority ?? 0,
        completed: task.completed ?? false,
        completedAt:
          task.completed && task.completedDaysAgo !== undefined
            ? at(-task.completedDaysAgo, 9)
            : null,
        dueAt:
          task.dueOffset !== undefined
            ? at(task.dueOffset, task.dueHour, task.dueMinute)
            : null,
        dueHasTime: task.dueHasTime ?? false,
        position: position++,
        userId: user.id,
        projectId: task.projectId ?? null,
        labels: {
          connect: (task.labels ?? [])
            .map((name) => labelIds.get(name))
            .filter((id): id is string => Boolean(id))
            .map((id) => ({ id })),
        },
        subTasks: task.subTasks
          ? {
              create: task.subTasks.map((subTask, index) => ({
                title: subTask.title,
                completed: subTask.completed ?? false,
                position: index,
              })),
            }
          : undefined,
      },
    });
  }

  console.log(`Seeded ${tasks.length} tasks for ${DEMO_EMAIL}.`);
  console.log(`Sign in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
