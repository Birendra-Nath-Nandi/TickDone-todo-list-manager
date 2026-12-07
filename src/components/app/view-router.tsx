"use client";

import { usePathname } from "next/navigation";
import { TaskListView } from "./task-list-view";
import { InsightsView } from "./insights-view";
import { SettingsView } from "./settings-view";
import { parseView } from "@/lib/views";

export function ViewRouter() {
  const pathname = usePathname() || "/app/today";
  const view = parseView(pathname);

  if (view.kind === "insights") return <InsightsView />;
  if (view.kind === "settings") return <SettingsView />;
  return <TaskListView view={view} />;
}
