"use client";

import { useState, type ReactNode } from "react";
import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import {
  AlignLeft,
  Check,
  CheckSquare,
  ChevronRight,
  Clock,
  Flag,
  GripVertical,
} from "lucide-react";
import { useApp } from "./app-provider";
import { formatDue, isDueToday, isOverdue } from "@/lib/date";
import { priorityMeta } from "@/lib/constants";
import type { Project, Task, ViewKind } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TaskRow({
  task,
  project,
  viewKind,
  onOpen,
  dragHandle,
  isDragging = false,
}: {
  task: Task;
  project?: Project;
  viewKind: ViewKind;
  onOpen: () => void;
  dragHandle?: ReactNode;
  isDragging?: boolean;
}) {
  const { toggleTask } = useApp();
  const [checking, setChecking] = useState(false);
  const priority = priorityMeta(task.priority);
  const overdue = isOverdue(task);
  const dueToday = isDueToday(task);
  const dueLabel = formatDue(task);
  const doneSubTasks = task.subTasks.filter((subTask) => subTask.completed).length;
  const completedLike = task.completed || checking;

  function handleRowKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key.toLowerCase() !== "y") return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
    event.preventDefault();
    void handleToggle(event as unknown as React.MouseEvent);
  }
  async function handleToggle(event: React.MouseEvent) {
    event.stopPropagation();
    if (checking) return;
    if (task.completed) {
      await toggleTask(task.id);
      return;
    }
    setChecking(true);
    window.setTimeout(async () => {
      try {
        await toggleTask(task.id);
      } finally {
        setChecking(false);
      }
    }, 240);
  }

  return (
    <div
      className={cn(
        "task-row group relative flex items-start gap-2.5 rounded-xl px-2 py-2.5 transition-[background-color,opacity] sm:gap-3 sm:px-3",
        task.completed && "opacity-60",
        isDragging && "opacity-30",
      )}
      data-task-id={task.id}
      onKeyDown={handleRowKeyDown}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={task.completed ? "Mark task incomplete" : "Mark task complete"}
        aria-pressed={completedLike}
        className="relative mt-[1px] flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-[6px]"
      >
        {checking && (
          <>
            <span className="absolute inset-0 animate-ping rounded-[6px] bg-accent/50" />
            {[0, 1, 2, 3, 4, 5].map((dot) => (
              <span
                key={dot}
                aria-hidden
                className="task-burst-dot"
                style={{ "--angle": `${dot * 60}deg` } as React.CSSProperties}
              />
            ))}
          </>
        )}
        <span
          className={cn(
            "relative flex h-full w-full items-center justify-center rounded-[6px] border-[1.5px] transition-all duration-200",
            completedLike
              ? "border-accent bg-accent text-accent-ink"
              : "border-border-strong bg-transparent text-transparent group-hover:border-accent/70",
          )}
        >
          <Check
            className={cn(
              "h-3 w-3 transition-transform duration-150",
              completedLike ? "scale-100" : "scale-0",
            )}
            strokeWidth={3.4}
          />
        </span>
      </button>

      <button
        type="button"
        onClick={onOpen}
        className="min-w-0 flex-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 rounded"
      >
        <span
          className={cn(
            "block text-[13.5px] font-medium leading-[1.45] tracking-[-0.012em] text-ink transition-colors sm:text-[14px]",
            task.completed && "line-through decoration-muted/50",
          )}
        >
          {task.title}
        </span>

        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-muted">
          {task.priority > 0 && (
            <span
              className="inline-flex items-center gap-1 font-medium"
              style={{ color: priority.color }}
              title={`${priority.label} priority`}
            >
              <Flag className="h-3 w-3" fill={priority.color} strokeWidth={1.5} />
              <span className="hidden sm:inline">{priority.short}</span>
            </span>
          )}

          {dueLabel && (
            <span
              className={cn(
                "inline-flex items-center gap-1 tabular-nums",
                overdue
                  ? "font-semibold text-danger"
                  : dueToday
                    ? "text-ink/75"
                    : "text-muted",
              )}
            >
              <Clock className="h-3 w-3" />
              {dueLabel}
            </span>
          )}

          {project && viewKind !== "project" && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              <span className="max-w-[120px] truncate">{project.name}</span>
            </span>
          )}

          {task.labels.slice(0, 2).map((label) => (
            <span
              key={label.id}
              className="inline-flex items-center gap-1.5"
            >
              <span
                className="h-1 w-1 rounded-full"
                style={{ backgroundColor: label.color }}
              />
              {label.name}
            </span>
          ))}

          {task.labels.length > 2 && (
            <span className="text-muted/70">+{task.labels.length - 2}</span>
          )}

          {task.subTasks.length > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CheckSquare className="h-3 w-3" />
              {doneSubTasks}/{task.subTasks.length}
            </span>
          )}

          {task.notes.trim() && (
            <span className="inline-flex items-center gap-1" title="Has notes">
              <AlignLeft className="h-3 w-3" />
            </span>
          )}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
        {dragHandle}
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open task details"
          className="flex h-7 w-6 items-center justify-center rounded-md text-muted/0 transition-colors group-hover:text-muted hover:bg-surface-2 hover:!text-ink"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function DragHandle({
  listeners,
  attributes,
}: {
  listeners?: DraggableSyntheticListeners;
  attributes?: DraggableAttributes;
}) {
  return (
    <button
      type="button"
      {...listeners}
      {...attributes}
      className="flex h-7 w-5 cursor-grab touch-none items-center justify-center rounded-md text-muted/0 transition-colors group-hover:text-muted/60 hover:bg-surface-2 hover:!text-ink active:cursor-grabbing"
      aria-label="Drag to reorder"
    >
      <GripVertical className="h-3.5 w-3.5" />
    </button>
  );
}
