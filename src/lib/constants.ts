import type { Priority } from "./types";

export const APP_NAME = "TickDone";

export const PRIORITIES: {
  value: Priority;
  label: string;
  short: string;
  color: string;
}[] = [
  { value: 0, label: "No priority", short: "None", color: "#7C8074" },
  { value: 1, label: "Low", short: "Low", color: "#8BB8FF" },
  { value: 2, label: "Medium", short: "Med", color: "#FFC857" },
  { value: 3, label: "High", short: "High", color: "#FF9F7A" },
  { value: 4, label: "Urgent", short: "Urgent", color: "#FF6B5E" },
];

export function priorityMeta(value: number) {
  return PRIORITIES[Math.max(0, Math.min(4, value))];
}

export const ACCENT_COLORS = [
  "#D7FF3F",
  "#8BB8FF",
  "#C5A8FF",
  "#FF9F7A",
  "#7EE787",
  "#FFC857",
  "#FF6B5E",
  "#F4A7C3",
] as const;

export const AVATAR_COLORS = [
  "#D7FF3F",
  "#8BB8FF",
  "#C5A8FF",
  "#FF9F7A",
  "#7EE787",
  "#FFC857",
] as const;

export const DEMO_EMAIL = "demo@tickdone.app";
export const DEMO_PASSWORD = "demo1234";

export const QUICK_ADD_HINT = "Try #design !high tomorrow";
