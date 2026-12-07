import {
  addDays,
  differenceInCalendarDays,
  format,
  isSameDay,
  startOfDay,
  startOfWeek,
} from "date-fns";
import { parseDate } from "./date";
import type { Task, AppView } from "./types";

export function isDueTodayOrOverdue(task: Task, now = new Date()) {
  const due = parseDate(task.dueAt);
  if (!due) return false;
  return startOfDay(due).getTime() <= startOfDay(now).getTime();
}

export function isUpcomingTask(task: Task, now = new Date()) {
  const due = parseDate(task.dueAt);
  if (!due) return false;
  return startOfDay(due).getTime() > startOfDay(now).getTime();
}

export function countsForSidebar(tasks: Task[]) {
  return {
    today: tasks.filter(
      (task) => !task.completed && isDueTodayOrOverdue(task),
    ).length,
    upcoming: tasks.filter(
      (task) => !task.completed && isUpcomingTask(task),
    ).length,
    inbox: tasks.filter((task) => !task.completed && !task.projectId).length,
    all: tasks.filter((task) => !task.completed).length,
    completed: tasks.filter((task) => task.completed).length,
  };
}

export function matchesView(task: Task, view: AppView, now = new Date()) {
  switch (view.kind) {
    case "today":
      return isDueTodayOrOverdue(task, now);
    case "upcoming":
      return isUpcomingTask(task, now);
    case "inbox":
      return !task.projectId;
    case "all":
      return true;
    case "completed":
      return task.completed;
    case "project":
      return task.projectId === view.id;
    case "label":
      return task.labels.some((label) => label.id === view.id);
    default:
      return false;
  }
}

export function completedForView(tasks: Task[], view: AppView, now = new Date()) {
  const completed = tasks.filter((task) => task.completed);
  if (view.kind === "completed") {
    return completed.sort(
      (a, b) =>
        (parseDate(b.completedAt)?.getTime() ?? 0) -
        (parseDate(a.completedAt)?.getTime() ?? 0),
    );
  }

  if (view.kind === "today" || view.kind === "upcoming") {
    return completed
      .filter((task) => {
        const completedAt = parseDate(task.completedAt);
        return completedAt ? isSameDay(completedAt, now) : false;
      })
      .sort(
        (a, b) =>
          (parseDate(b.completedAt)?.getTime() ?? 0) -
          (parseDate(a.completedAt)?.getTime() ?? 0),
      );
  }

  return completed.filter((task) => matchesView(task, view, now));
}

export function activeForView(tasks: Task[], view: AppView, now = new Date()) {
  if (view.kind === "completed") return [];
  return tasks.filter(
    (task) => !task.completed && matchesView(task, view, now),
  );
}

export interface DayBucket {
  key: string;
  date: Date;
  count: number;
}

export function completionStats(tasks: Task[], now = new Date()) {
  const completed = tasks.filter((task) => task.completed);
  const open = tasks.filter((task) => !task.completed);
  const completedDates = completed
    .map((task) => parseDate(task.completedAt))
    .filter((date): date is Date => Boolean(date));

  const completedToday = completedDates.filter((date) =>
    isSameDay(date, now),
  ).length;

  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const completedThisWeek = completedDates.filter(
    (date) => date.getTime() >= weekStart.getTime(),
  ).length;

  const days: DayBucket[] = Array.from({ length: 7 }, (_, index) => {
    const date = startOfDay(addDays(now, index - 6));
    return {
      key: format(date, "yyyy-MM-dd"),
      date,
      count: completedDates.filter((completedDate) =>
        isSameDay(completedDate, date),
      ).length,
    };
  });

  const completionKeys = new Set(
    completedDates.map((date) => format(date, "yyyy-MM-dd")),
  );
  let cursor = startOfDay(now);
  if (!completionKeys.has(format(cursor, "yyyy-MM-dd"))) {
    cursor = addDays(cursor, -1);
  }
  let streak = 0;
  while (completionKeys.has(format(cursor, "yyyy-MM-dd"))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  const total = tasks.length;
  const completionRate = total === 0 ? 0 : Math.round((completed.length / total) * 100);

  const overdue = open.filter((task) => {
    const due = parseDate(task.dueAt);
    if (!due) return false;
    if (task.dueHasTime) return due.getTime() < now.getTime();
    return differenceInCalendarDays(startOfDay(due), startOfDay(now)) < 0;
  }).length;

  const priorityCounts = [0, 1, 2, 3, 4].map((priority) => ({
    priority,
    count: open.filter((task) => task.priority === priority).length,
  }));

  const recent = completed
    .filter((task) => task.completedAt)
    .sort(
      (a, b) =>
        (parseDate(b.completedAt)?.getTime() ?? 0) -
        (parseDate(a.completedAt)?.getTime() ?? 0),
    )
    .slice(0, 5);

  return {
    total,
    completed: completed.length,
    open: open.length,
    completedToday,
    completedThisWeek,
    completionRate,
    streak,
    days,
    overdue,
    priorityCounts,
    recent,
  };
}
