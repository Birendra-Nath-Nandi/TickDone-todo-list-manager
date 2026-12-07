import { addDays, setHours, setMinutes, startOfDay } from "date-fns";
import type { Priority } from "./types";

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

const PRIORITY_WORDS: Record<string, Priority> = {
  none: 0,
  low: 1,
  medium: 2,
  med: 2,
  high: 3,
  urgent: 4,
};

export interface ParsedQuickAdd {
  title: string;
  priority?: Priority;
  dueAt?: Date;
  dueHasTime: boolean;
  labelNames: string[];
}

export function parseQuickAdd(input: string, now = new Date()): ParsedQuickAdd {
  let working = input;
  const labelNames: string[] = [];

  for (const match of working.matchAll(/#([\p{L}\p{N}_-]+)/gu)) {
    if (match[1] && !labelNames.includes(match[1])) labelNames.push(match[1]);
  }
  working = working.replace(/#[\p{L}\p{N}_-]+/gu, " ");

  let priority: Priority | undefined;
  const priorityMatch = working.match(
    /(?:^|\s)!(urgent|high|medium|med|low|none)(?=\s|$)/i,
  );
  if (priorityMatch?.[1]) {
    priority = PRIORITY_WORDS[priorityMatch[1].toLowerCase()];
    working = working.replace(priorityMatch[0], " ");
  }

  let hasTime = false;
  let hour: number | null = null;
  let minute = 0;
  const timeMatch = working.match(
    /\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i,
  );
  if (timeMatch) {
    hour = Number(timeMatch[1]);
    minute = Number(timeMatch[2] ?? 0);
    const suffix = timeMatch[3]?.toLowerCase();
    if (suffix === "pm" && hour < 12) hour += 12;
    if (suffix === "am" && hour === 12) hour = 0;
    if (hour > 23 || minute > 59) {
      hour = null;
      minute = 0;
    } else {
      hasTime = true;
      working = working.replace(timeMatch[0], " ");
    }
  }

  let due: Date | null = null;

  const datePatterns: {
    pattern: RegExp;
    resolve: (match: RegExpMatchArray, base: Date) => Date;
  }[] = [
    {
      pattern: /\bnext week\b/i,
      resolve: (_match, base) => addDays(startOfDay(base), 7),
    },
    {
      pattern: /\btoday\b/i,
      resolve: (_match, base) => startOfDay(base),
    },
    {
      pattern: /\btomorrow\b/i,
      resolve: (_match, base) => addDays(startOfDay(base), 1),
    },
    {
      pattern: /\bin\s+(\d{1,2})\s+days?\b/i,
      resolve: (match, base) => addDays(startOfDay(base), Number(match[1] ?? 0)),
    },
    {
      pattern:
        /\b(?:next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)\b/i,
      resolve: (match, base) => {
        const raw = (match[1] ?? "").toLowerCase();
        const index = WEEKDAYS.findIndex((day) =>
          [day, day.slice(0, 3)].includes(raw.length <= 3 ? raw : raw.slice(0, 3)),
        );
        const normalized = WEEKDAYS.findIndex((day) => day.startsWith(raw.slice(0, 3)));
        const target = index >= 0 ? index : normalized;
        if (target < 0) return startOfDay(base);
        let diff = (target - base.getDay() + 7) % 7;
        if (diff === 0 && /next/i.test(match[0])) diff = 7;
        return addDays(startOfDay(base), diff);
      },
    },
  ];

  for (const { pattern, resolve } of datePatterns) {
    const match = working.match(pattern);
    if (!match) continue;
    due = resolve(match, now);
    working = working.replace(match[0], " ");
    break;
  }

  if (!due && hasTime) due = startOfDay(now);
  if (due && hasTime && hour !== null) {
    due = setMinutes(setHours(due, hour), minute);
  }

  const title = working.replace(/\s+/g, " ").trim();

  return {
    title: title || input.trim(),
    priority,
    dueAt: due ?? undefined,
    dueHasTime: hasTime,
    labelNames,
  };
}
