"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Calendar, Check, Flag, Hash, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "./app-provider";
import { parseQuickAdd } from "@/lib/quick-add";
import { ACCENT_COLORS, priorityMeta } from "@/lib/constants";
import { formatDue } from "@/lib/date";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";

export function QuickAdd({
  defaultProjectId = null,
  defaultDueAt = null,
  defaultDueHasTime = false,
  defaultLabelIds,
  placeholder = "Add a task…  #label  !high  tomorrow",
  onCreated,
  className,
}: {
  defaultProjectId?: string | null;
  defaultDueAt?: Date | null;
  defaultDueHasTime?: boolean;
  defaultLabelIds?: string[];
  placeholder?: string;
  onCreated?: (task: Task) => void;
  className?: string;
}) {
  const { data, createTask, createLabel, quickAddSignal } = useApp();
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parsed = useMemo(() => parseQuickAdd(value), [value]);
  const due = parsed.dueAt ?? defaultDueAt;
  const dueHasTime = parsed.dueAt ? parsed.dueHasTime : defaultDueHasTime;
  const priority = parsed.priority !== undefined ? priorityMeta(parsed.priority) : null;
  const hasPreview = parsed.labelNames.length > 0 || Boolean(parsed.priority) || Boolean(parsed.dueAt);
  const canSubmit = value.trim().length > 0 && !saving;

  useEffect(() => {
    if (quickAddSignal > 0) {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [quickAddSignal]);

  useEffect(() => {
    return () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
    };
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit || !data) return;
    setSaving(true);
    try {
      const labelIds: string[] = [];
      const known = new Map(
        data.labels.map((label) => [label.name.toLowerCase(), label]),
      );
      for (const name of parsed.labelNames) {
        const existing = known.get(name.toLowerCase());
        if (existing) {
          labelIds.push(existing.id);
          continue;
        }
        const color = ACCENT_COLORS[(data.labels.length + labelIds.length) % ACCENT_COLORS.length];
        const created = await createLabel({ name, color });
        known.set(name.toLowerCase(), created);
        labelIds.push(created.id);
      }

      const created = await createTask({
        title: parsed.title,
        priority: parsed.priority,
        dueAt: due ? due.toISOString() : null,
        dueHasTime,
        projectId: defaultProjectId,
        labelIds: [...new Set([...(defaultLabelIds ?? []), ...labelIds])],
      });
      setValue("");
      setJustAdded(true);
      if (addedTimer.current) clearTimeout(addedTimer.current);
      addedTimer.current = setTimeout(() => setJustAdded(false), 1400);
      onCreated?.(created);
      inputRef.current?.focus();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add the task.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={cn(
        "relative rounded-2xl border border-border bg-surface shadow-[0_1px_0_rgba(255,255,255,0.02)] transition-all duration-200",
        focused && "border-accent/50 shadow-[0_0_0_4px_rgba(215,255,63,0.06)]",
        className,
      )}
    >
      <form onSubmit={handleSubmit}>
        <div className="flex items-center gap-2 px-3 py-2 sm:gap-2.5 sm:px-3.5">
          <span
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors",
              focused ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted",
            )}
          >
            {justAdded ? (
              <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
            ) : (
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            )}
          </span>
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.currentTarget.blur();
                setValue("");
              }
            }}
            placeholder={placeholder}
            aria-label="Quick add a task"
            maxLength={280}
            className="h-7 min-w-0 flex-1 bg-transparent text-[13.5px] font-medium tracking-[-0.01em] text-ink outline-none placeholder:font-normal placeholder:text-muted/70"
          />
          <button
            type="submit"
            disabled={!canSubmit}
            aria-label="Add task"
            className={cn(
              "flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-all",
              canSubmit
                ? "bg-accent text-accent-ink hover:brightness-105"
                : "bg-surface-2 text-muted/50",
            )}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <span className="hidden sm:inline">Add</span>
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.5} />
              </>
            )}
          </button>
        </div>

        {(focused || hasPreview) && (
          <div className="flex min-h-[29px] flex-wrap items-center gap-1.5 border-t border-border/60 px-3 py-1.5 sm:px-3.5">
            {priority && parsed.priority ? (
              <span
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                style={{
                  color: priority.color,
                  backgroundColor: `${priority.color}18`,
                }}
              >
                <Flag className="h-2.5 w-2.5" fill={priority.color} />
                {priority.label}
              </span>
            ) : null}
            {due ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                <Calendar className="h-2.5 w-2.5" />
                {formatDue({ dueAt: due.toISOString(), dueHasTime })}
              </span>
            ) : null}
            {parsed.labelNames.map((name) => (
              <span
                key={name}
                className="inline-flex items-center gap-0.5 rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-muted"
              >
                <Hash className="h-2.5 w-2.5" />
                {name}
              </span>
            ))}
            {!hasPreview && (
              <span className="text-[10.5px] text-muted/60">
                Type <span className="font-mono text-muted">#</span> for labels, <span className="font-mono text-muted">!</span> for priority,
                or <span className="font-mono text-muted">tomorrow</span> for a date.
              </span>
            )}
            {hasPreview && (
              <span className="ml-auto hidden text-[10px] text-muted/50 sm:inline">
                Press Enter to add
              </span>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
