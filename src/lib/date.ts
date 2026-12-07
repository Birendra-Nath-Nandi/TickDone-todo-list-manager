import {
  differenceInCalendarDays,
  format,
  isSameDay,
  isTomorrow,
  isYesterday,
  startOfDay,
} from "date-fns";
import type { Task } from "./types";

export function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dateKey(value: string | Date): string {
  return format(value instanceof Date ? value : new Date(value), "yyyy-MM-dd");
}

export function todayStart(now = new Date()) {
  return startOfDay(now);
}

export function isOverdue(
  task: Pick<Task, "completed" | "dueAt" | "dueHasTime">,
  now = new Date(),
) {
  if (task.completed) return false;
  const due = parseDate(task.dueAt);
  if (!due) return false;
  if (task.dueHasTime) return due.getTime() < now.getTime();
  return startOfDay(due).getTime() < startOfDay(now).getTime();
}

export function isDueToday(task: Pick<Task, "dueAt">, now = new Date()) {
  const due = parseDate(task.dueAt);
  return Boolean(due && isSameDay(due, now));
}

export function isDueThisWeek(task: Pick<Task, "dueAt">, now = new Date()) {
  const due = parseDate(task.dueAt);
  if (!due) return false;
  const days = differenceInCalendarDays(due, now);
  return days >= 0 && days < 7;
}

export function formatTime(date: Date) {
  return format(date, "h:mm a");
}

export function formatDue(task: Pick<Task, "dueAt" | "dueHasTime">, now = new Date()) {
  const due = parseDate(task.dueAt);
  if (!due) return null;
  const time = task.dueHasTime ? format(due, "h:mm a") : null;

  if (isSameDay(due, now)) return time ? `Today · ${time}` : "Today";
  if (isTomorrow(due)) return time ? `Tomorrow · ${time}` : "Tomorrow";
  if (isYesterday(due)) return time ? `Yesterday · ${time}` : "Yesterday";

  const dayDiff = differenceInCalendarDays(due, now);
  if (dayDiff > 0 && dayDiff < 7) {
    return time ? `${format(due, "EEE")} · ${time}` : format(due, "EEEE");
  }

  const dateLabel = format(
    due,
    due.getFullYear() === now.getFullYear() ? "MMM d" : "MMM d, yyyy",
  );
  return time ? `${dateLabel} · ${time}` : dateLabel;
}

export function formatDateGroup(date: Date, now = new Date()) {
  if (isSameDay(date, now)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  if (isYesterday(date)) return "Yesterday";
  const dayDiff = differenceInCalendarDays(date, now);
  if (dayDiff > 1 && dayDiff < 7) return format(date, "EEEE");
  return format(date, "EEEE, MMM d");
}

export function formatDateTime(value: string, now = new Date()) {
  const date = parseDate(value);
  if (!date) return "";
  if (isSameDay(date, now)) return `Today at ${format(date, "h:mm a")}`;
  return format(date, "MMM d, yyyy");
}

export function localDateInputValue(value: string | null | undefined) {
  const date = parseDate(value);
  return date ? format(date, "yyyy-MM-dd") : "";
}

export function localTimeInputValue(value: string | null | undefined) {
  const date = parseDate(value);
  return date ? format(date, "HH:mm") : "";
}

export function dateFromInputs(dateValue: string, timeValue: string, hasTime: boolean) {
  if (!dateValue) return null;
  const [year, month, day] = dateValue.split("-").map(Number);
  if (!year || !month || !day) return null;
  if (hasTime && timeValue) {
    const [hours, minutes] = timeValue.split(":").map(Number);
    return new Date(year, month - 1, day, hours || 0, minutes || 0, 0, 0);
  }
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function startOfTodayIso() {
  return startOfDay(new Date()).toISOString();
}
