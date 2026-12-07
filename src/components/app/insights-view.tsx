"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { format } from "date-fns";
import {
  ArrowUpRight,
  CheckCircle2,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useApp } from "./app-provider";
import { PRIORITIES, priorityMeta } from "@/lib/constants";
import { formatDateTime } from "@/lib/date";
import { completionStats } from "@/lib/task-metrics";

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 text-[26px] font-bold leading-none tracking-[-0.04em] tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-[11px] text-muted">{hint}</p>
    </div>
  );
}

export function InsightsView() {
  const snapshot = useApp();
  const data = snapshot.data;
  if (!data) return null;

  const stats = completionStats(data.tasks);
  const maxDay = Math.max(1, ...stats.days.map((day) => day.count));
  const busiestProject = data.projects
    .map((project) => ({
      project,
      open: data.tasks.filter(
        (task) => !task.completed && task.projectId === project.id,
      ).length,
    }))
    .sort((a, b) => b.open - a.open)
    .slice(0, 4);

  return (
    <div>
      <header className="mb-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
          Insights
        </p>
        <h1 className="mt-1.5 text-[30px] font-bold leading-[1.05] tracking-[-0.045em] sm:text-[38px]">
          Proof of
          <span className="ml-2 font-serif text-[0.92em] font-normal italic tracking-[-0.02em] text-muted">
            progress
          </span>
        </h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
          A quiet look at how your week is actually going.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard
          label="Completed today"
          value={String(stats.completedToday)}
          hint={stats.completedToday === 0 ? "Plenty of day left" : "Keep the streak alive"}
        />
        <StatCard
          label="This week"
          value={String(stats.completedThisWeek)}
          hint="Tasks wrapped since Monday"
        />
        <StatCard
          label="Current streak"
          value={`${stats.streak}d`}
          hint={stats.streak > 1 ? "Days in a row with a win" : "Finish one thing today"}
        />
        <StatCard
          label="All-time rate"
          value={`${stats.completionRate}%`}
          hint={`${stats.completed} of ${stats.total} tasks finished`}
        />
      </div>

      <section className="mt-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold tracking-[-0.02em]">Last 7 days</h2>
            <p className="mt-0.5 text-[11px] text-muted">Tasks completed each day</p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[10.5px] font-semibold text-accent-strong">
            <TrendingUp className="h-3 w-3" />
            {stats.completedThisWeek} this week
          </span>
        </div>
        <div className="mt-5 flex h-36 flex-none items-end gap-1.5 sm:gap-2.5">
          {stats.days.map((day, index) => {
            const height = day.count === 0 ? 3 : Math.max(8, (day.count / maxDay) * 100);
            const isToday = index === stats.days.length - 1;
            return (
              <div key={day.key} className="group flex h-full flex-1 flex-col items-center gap-2">
                <div className="relative flex w-full flex-1 items-end rounded-md bg-surface-2">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${height}%` }}
                    transition={{ delay: index * 0.04, type: "spring", stiffness: 120, damping: 18 }}
                    className="w-full rounded-md bg-surface-3"
                    style={{
                      backgroundColor: isToday ? "var(--accent)" : undefined,
                      opacity: isToday ? 0.9 : barOpacity(day.count, maxDay),
                    }}
                  >
                    {day.count > 0 && (
                      <span
                        className="absolute -top-4 left-0 right-0 text-center text-[10px] font-semibold tabular-nums text-muted"
                      >
                        {day.count}
                      </span>
                    )}
                  </motion.div>
                </div>
                <span className="text-[9.5px] font-medium uppercase tracking-[0.06em] text-muted/70">
                  {format(day.date, "EEE")}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="text-[13px] font-semibold tracking-[-0.02em]">Open by priority</h2>
          <div className="mt-3 space-y-2">
            {[...PRIORITIES].reverse().map((item) => {
              const count = stats.priorityCounts.find(
                (entry) => entry.priority === item.value,
              )?.count ?? 0;
              const width = stats.open === 0 ? 0 : (count / stats.open) * 100;
              return (
                <div key={item.value} className="flex items-center gap-2.5">
                  <span className="w-14 shrink-0 text-[10.5px] font-medium text-muted">
                    {item.label}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{ width: `${width}%`, backgroundColor: item.color }}
                    />
                  </div>
                  <span className="w-6 shrink-0 text-right font-mono text-[10.5px] tabular-nums text-muted">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
          {stats.overdue > 0 && (
            <p className="mt-4 flex items-center gap-1.5 rounded-lg bg-danger-soft px-2.5 py-1.5 text-[11px] font-medium text-danger">
              <Flame className="h-3 w-3" />
              {stats.overdue} overdue {stats.overdue === 1 ? "task" : "tasks"} need a rescue
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="text-[13px] font-semibold tracking-[-0.02em]">Where the work sits</h2>
          <div className="mt-3 space-y-2">
            {busiestProject.length === 0 && (
              <p className="text-[11.5px] text-muted">
                Create a project to see how your tasks distribute.
              </p>
            )}
            {busiestProject.map(({ project, open }) => (
              <Link
                key={project.id}
                href={`/app/projects/${project.id}`}
                className="flex items-center gap-2.5 rounded-lg px-1 py-1 transition-colors hover:bg-surface-2"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-md text-[11px]"
                  style={{ backgroundColor: `${project.color}18`, color: project.color }}
                >
                  {project.emoji || "•"}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                  {project.name}
                </span>
                <span className="font-mono text-[10.5px] tabular-nums text-muted">{open}</span>
                <ArrowUpRight className="h-3 w-3 text-muted/50" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-accent-strong" />
          <h2 className="text-[13px] font-semibold tracking-[-0.02em]">Recently completed</h2>
          <Link
            href="/app/completed"
            className="ml-auto text-[10.5px] font-medium text-muted hover:text-ink"
          >
            See all
          </Link>
        </div>
        <div className="mt-3 space-y-0.5">
          {stats.recent.length === 0 && (
            <p className="py-3 text-[11.5px] text-muted">
              Nothing yet. Your first completion lands here.
            </p>
          )}
          {stats.recent.map((task) => (
            <div key={task.id} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent-strong" />
              <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{task.title}</span>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: priorityMeta(task.priority).color }}
              />
              <span className="shrink-0 font-mono text-[10px] text-muted/60">
                {task.completedAt ? formatDateTime(task.completedAt) : ""}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 flex items-center gap-2 text-[10.5px] text-muted/70">
        <Target className="h-3 w-3" />
        Small wins compound. This page only measures — it never judges.
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          <CheckCircle2 className="h-3 w-3" /> {stats.open} open tasks
        </span>
      </div>
    </div>
  );
}

function barOpacity(count: number, max: number) {
  if (count === 0) return 1;
  return 0.28 + (count / max) * 0.6;
}
