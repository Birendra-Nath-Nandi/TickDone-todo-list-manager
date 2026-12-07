"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { addDays, startOfDay } from "date-fns";
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronRight,
  Copy,
  Flag,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "./app-provider";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PRIORITIES, priorityMeta } from "@/lib/constants";
import {
  dateFromInputs,
  formatDateTime,
  formatDue,
  localDateInputValue,
  localTimeInputValue,
  parseDate,
} from "@/lib/date";
import type { Task, TaskUpdateInput } from "@/lib/types";
import { cn } from "@/lib/utils";

type SaveState = "idle" | "saving" | "saved" | "error";

export function TaskDetails() {
  const { data, selectedTaskId } = useApp();
  const task = data?.tasks.find((item) => item.id === selectedTaskId);
  return (
    <AnimatePresence>
      {task ? <TaskDetailsPanel key={task.id} task={task} /> : null}
    </AnimatePresence>
  );
}

function TaskDetailsPanel({ task }: { task: Task }) {
  const {
    data,
    closeTask,
    updateTask,
    toggleTask,
    deleteTask,
    createTask,
    createLabel,
    openTask,
  } = useApp();
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [newLabelOpen, setNewLabelOpen] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ title?: string; notes?: string }>({});

  const project = data?.projects.find((item) => item.id === task.projectId);
  const priority = priorityMeta(task.priority);
  const due = formatDue(task);
  const doneSubTasks = task.subTasks.filter((item) => item.completed).length;
  const dueDateValue = localDateInputValue(task.dueAt);
  const dueTimeValue = localTimeInputValue(task.dueAt);

  function resizeTextarea(element: HTMLTextAreaElement | null) {
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }

  useEffect(() => {
    resizeTextarea(titleRef.current);
    resizeTextarea(notesRef.current);
  }, [task.id]);

  useEffect(() => {
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
      if (savedTimer.current) clearTimeout(savedTimer.current);
      const patch = pending.current;
      if (patch.title !== undefined || patch.notes !== undefined) {
        void updateTask(task.id, patch).catch(() => undefined);
      }
    };
  }, [task.id, updateTask]);

  function markSaved() {
    setSaveState("saved");
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaveState("idle"), 1600);
  }

  async function flushPending() {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = null;
    const patch = pending.current;
    pending.current = {};
    if (patch.title === undefined && patch.notes === undefined) return;
    setSaveState("saving");
    try {
      await updateTask(task.id, patch);
      markSaved();
    } catch {
      setSaveState("error");
    }
  }

  function scheduleSave(field: "title" | "notes", value: string) {
    pending.current[field] = value;
    setSaveState("saving");
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => void flushPending(), 550);
  }

  async function update(patch: TaskUpdateInput) {
    try {
      await updateTask(task.id, patch);
      markSaved();
    } catch {
      // The provider surfaces the error as a toast.
    }
  }

  function setDue(days: number) {
    const next = startOfDay(addDays(new Date(), days)).toISOString();
    void update({ dueAt: next, dueHasTime: false });
  }

  function onDateChange(value: string) {
    if (!value) {
      void update({ dueAt: null, dueHasTime: false });
      return;
    }
    const time = dueTimeValue || "09:00";
    const next = dateFromInputs(value, time, task.dueHasTime);
    void update({ dueAt: next ? next.toISOString() : null, dueHasTime: task.dueHasTime });
  }

  function onTimeChange(value: string) {
    if (!value) {
      void update({ dueHasTime: false });
      return;
    }
    const date = dueDateValue || localDateInputValue(new Date().toISOString());
    const next = dateFromInputs(date, value, true);
    void update({ dueAt: next ? next.toISOString() : null, dueHasTime: true });
  }

  async function addSubtask() {
    const value = subtaskTitle.trim();
    if (!value) return;
    setSubtaskTitle("");
    await update({
      subTasks: [
        ...task.subTasks.map((item) => ({
          id: item.id,
          title: item.title,
          completed: item.completed,
        })),
        { title: value, completed: false },
      ],
    });
  }

  function toggleSubtask(id: string) {
    void update({
      subTasks: task.subTasks.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    });
  }

  function removeSubtask(id: string) {
    void update({
      subTasks: task.subTasks.filter((item) => item.id !== id),
    });
  }

  function toggleLabel(id: string) {
    const ids = task.labels.map((label) => label.id);
    const next = ids.includes(id)
      ? ids.filter((labelId) => labelId !== id)
      : [...ids, id];
    void update({ labelIds: next });
  }

  async function addLabel(event: React.FormEvent) {
    event.preventDefault();
    const value = newLabelName.trim();
    if (!value) return;
    try {
      const label = await createLabel({
        name: value,
        color: PRIORITIES[2].color,
      });
      await update({
        labelIds: [...new Set([...task.labels.map((item) => item.id), label.id])],
      });
      setNewLabelName("");
      setNewLabelOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the label.");
    }
  }

  async function duplicate() {
    setDuplicating(true);
    try {
      const created = await createTask({
        title: `${task.title} (copy)`,
        notes: task.notes,
        priority: task.priority,
        dueAt: task.dueAt,
        dueHasTime: task.dueHasTime,
        projectId: task.projectId,
        labelIds: task.labels.map((label) => label.id),
        subTasks: task.subTasks.map((item) => ({
          title: item.title,
          completed: item.completed,
        })),
      });
      toast.success("Task duplicated");
      openTask(created.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not duplicate the task.");
    } finally {
      setDuplicating(false);
    }
  }

  async function toggleCompletion() {
    try {
      await toggleTask(task.id);
    } catch {
      // The provider surfaces the error.
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await deleteTask(task.id);
      closeTask();
      toast.success("Task deleted");
    } catch {
      // The provider surfaces the error.
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  }

  return (
    <>
      <motion.button
        type="button"
        aria-label="Close task details"
        className="fixed inset-0 z-[70] bg-black/25 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeTask}
      />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label="Task details"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 360, damping: 34 }}
        className="fixed inset-y-0 right-0 z-[75] flex w-full flex-col border-l border-border bg-surface shadow-[-24px_0_60px_-20px_rgba(0,0,0,0.35)] sm:w-[480px]"
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4 sm:px-5">
          {project ? (
            <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-muted">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              <span className="truncate">{project.name}</span>
            </span>
          ) : (
            <span className="text-[11px] font-medium text-muted">Inbox</span>
          )}
          <span className="ml-auto flex items-center gap-2 text-[10px] font-medium text-muted">
            {saveState === "saving" && (
              <>
                <Loader2 className="h-3 w-3 animate-spin" /> Saving…
              </>
            )}
            {saveState === "saved" && (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-success" /> Saved
              </>
            )}
            {saveState === "error" && (
              <span className="text-danger">Couldn't save</span>
            )}
          </span>
          <button
            type="button"
            onClick={closeTask}
            aria-label="Close"
            className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scroll-fade flex-1 overflow-y-auto px-4 pb-10 pt-5 sm:px-6">
          <button
            type="button"
            onClick={() => {
              void toggleCompletion();
            }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors",
              task.completed
                ? "border-accent/25 bg-accent-soft"
                : "border-border bg-surface-2/40 hover:border-border-strong",
            )}
          >
            <span
              className={cn(
                "flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border-[1.5px]",
                task.completed
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-border-strong text-transparent",
              )}
            >
              <Check className="h-3 w-3" strokeWidth={3.5} />
            </span>
            <span className="text-[12px] font-semibold">
              {task.completed ? "Completed" : "Mark as complete"}
            </span>
            {task.completedAt && (
              <span className="ml-auto text-[10px] text-muted">
                {formatDateTime(task.completedAt)}
              </span>
            )}
          </button>

          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              scheduleSave("title", event.target.value);
              resizeTextarea(event.currentTarget);
            }}
            onBlur={() => {
              if (!title.trim()) {
                setTitle(task.title);
                delete pending.current.title;
              }
            }}
            aria-label="Task title"
            className={cn(
              "mt-4 block w-full resize-none bg-transparent text-[22px] font-bold leading-[1.2] tracking-[-0.035em] text-ink outline-none placeholder:text-muted/60",
              task.completed && "text-muted line-through decoration-muted/40",
            )}
            placeholder="Untitled task"
            maxLength={280}
          />

          <textarea
            ref={notesRef}
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              scheduleSave("notes", event.target.value);
              resizeTextarea(event.currentTarget);
            }}
            aria-label="Task notes"
            placeholder="Add notes, context, links…"
            rows={2}
            className="mt-2 block min-h-[44px] w-full resize-none bg-transparent text-[12.5px] leading-relaxed text-muted outline-none placeholder:text-muted/50 focus:text-ink"
          />

          <div className="mt-5 space-y-2.5">
            <div className="rounded-xl border border-border bg-surface-2/30 p-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-muted" />
                <span className="text-[11px] font-semibold">Due date</span>
                <span className="ml-auto text-[10.5px] text-muted">
                  {due ?? "No deadline"}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: "Today", days: 0 },
                  { label: "Tomorrow", days: 1 },
                  { label: "Next week", days: 7 },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setDue(item.days)}
                    className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10.5px] font-medium text-muted transition-colors hover:border-border-strong hover:text-ink"
                  >
                    {item.label}
                  </button>
                ))}
                {task.dueAt && (
                  <button
                    type="button"
                    onClick={() => void update({ dueAt: null, dueHasTime: false })}
                    className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10.5px] font-medium text-muted transition-colors hover:border-danger/30 hover:text-danger"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="date"
                  value={dueDateValue}
                  onChange={(event) => onDateChange(event.target.value)}
                  aria-label="Due date"
                  className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 text-[11px] text-ink outline-none focus:border-accent/60 dark:[color-scheme:dark] [color-scheme:light]"
                />
                <input
                  type="time"
                  value={dueTimeValue}
                  onChange={(event) => onTimeChange(event.target.value)}
                  aria-label="Due time"
                  className="h-8 w-[92px] rounded-lg border border-border bg-surface px-2 text-[11px] text-ink outline-none focus:border-accent/60 dark:[color-scheme:dark] [color-scheme:light]"
                />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-2/30 p-3">
              <div className="flex items-center gap-2">
                <Flag className="h-3.5 w-3.5 text-muted" />
                <span className="text-[11px] font-semibold">Priority</span>
                <span
                  className="ml-auto text-[10.5px] font-medium"
                  style={{ color: priority.color }}
                >
                  {priority.label}
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-5 gap-1">
                {PRIORITIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => void update({ priority: item.value })}
                    className={cn(
                      "flex h-7 items-center justify-center gap-1 rounded-lg border text-[9.5px] font-semibold transition-all",
                      task.priority === item.value
                        ? "border-transparent"
                        : "border-border bg-surface text-muted hover:text-ink",
                    )}
                    style={
                      task.priority === item.value
                        ? {
                            backgroundColor: `${item.color}1f`,
                            color: item.color,
                            boxShadow: `inset 0 0 0 1px ${item.color}55`,
                          }
                        : undefined
                    }
                  >
                    <Flag className="h-2.5 w-2.5" fill={item.color} strokeWidth={1.4} />
                    <span className="hidden sm:inline">{item.short}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-2/30 p-3">
              <div className="flex items-center gap-2">
                <ChevronRight className="h-3.5 w-3.5 text-muted" />
                <span className="text-[11px] font-semibold">Project</span>
                <select
                  value={task.projectId ?? ""}
                  onChange={(event) =>
                    void update({ projectId: event.target.value || null })
                  }
                  aria-label="Project"
                  className="ml-auto h-7 max-w-[180px] rounded-lg border border-border bg-surface px-2 text-[11px] font-medium text-ink outline-none focus:border-accent/60"
                >
                  <option value="">No project</option>
                  {data?.projects.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.emoji ? `${item.emoji}  ` : ""}
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-2/30 p-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold">Labels</span>
                <button
                  type="button"
                  onClick={() => setNewLabelOpen((value) => !value)}
                  className="ml-auto flex items-center gap-1 text-[10.5px] font-medium text-muted hover:text-ink"
                >
                  <Plus className="h-3 w-3" /> New
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {data?.labels.map((label) => {
                  const selected = task.labels.some((item) => item.id === label.id);
                  return (
                    <button
                      key={label.id}
                      type="button"
                      onClick={() => toggleLabel(label.id)}
                      aria-pressed={selected}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-all",
                        selected
                          ? "border-transparent"
                          : "border-border bg-surface text-muted hover:text-ink",
                      )}
                      style={
                        selected
                          ? {
                              backgroundColor: `${label.color}18`,
                              color: label.color,
                              boxShadow: `inset 0 0 0 1px ${label.color}45`,
                            }
                          : undefined
                      }
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: label.color }}
                      />
                      {label.name}
                    </button>
                  );
                })}
                {data?.labels.length === 0 && !newLabelOpen && (
                  <span className="text-[11px] text-muted/70">
                    No labels yet. Create your first one.
                  </span>
                )}
              </div>
              {newLabelOpen && (
                <form onSubmit={addLabel} className="mt-2 flex gap-1.5">
                  <input
                    value={newLabelName}
                    onChange={(event) => setNewLabelName(event.target.value)}
                    autoFocus
                    placeholder="Label name"
                    maxLength={24}
                    className="h-7 min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 text-[11px] text-ink outline-none focus:border-accent/60"
                  />
                  <button
                    type="submit"
                    className="h-7 rounded-lg bg-accent px-2.5 text-[10.5px] font-semibold text-accent-ink"
                  >
                    Add
                  </button>
                </form>
              )}
            </div>

            <div className="rounded-xl border border-border bg-surface-2/30 p-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-3.5 w-3.5 text-muted" />
                <span className="text-[11px] font-semibold">Subtasks</span>
                <span className="ml-auto font-mono text-[10px] tabular-nums text-muted">
                  {doneSubTasks}/{task.subTasks.length}
                </span>
              </div>
              {task.subTasks.length > 0 && (
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-300"
                    style={{
                      width: `${task.subTasks.length === 0 ? 0 : (doneSubTasks / task.subTasks.length) * 100}%`,
                    }}
                  />
                </div>
              )}
              <div className="mt-2 space-y-0.5">
                {task.subTasks.map((subTask) => (
                  <div key={subTask.id} className="flex items-center gap-2 rounded-lg px-0.5 py-1">
                    <button
                      type="button"
                      onClick={() => toggleSubtask(subTask.id)}
                      aria-label={
                        subTask.completed
                          ? "Mark subtask incomplete"
                          : "Mark subtask complete"
                      }
                      className={cn(
                        "flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                        subTask.completed
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-border-strong text-transparent",
                      )}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                    </button>
                    <span
                      className={cn(
                        "min-w-0 flex-1 text-[12px]",
                        subTask.completed && "text-muted line-through",
                      )}
                    >
                      {subTask.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSubtask(subTask.id)}
                      aria-label="Delete subtask"
                      className="flex h-5 w-5 items-center justify-center rounded text-muted/40 hover:text-danger"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  value={subtaskTitle}
                  onChange={(event) => setSubtaskTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void addSubtask();
                    }
                  }}
                  placeholder="Add a subtask"
                  maxLength={140}
                  className="h-7 min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 text-[11px] text-ink outline-none focus:border-accent/60"
                />
                <button
                  type="button"
                  onClick={() => void addSubtask()}
                  disabled={!subtaskTitle.trim()}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:text-ink disabled:opacity-40"
                  aria-label="Add subtask"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void duplicate()}
              loading={duplicating}
              icon={<Copy className="h-3.5 w-3.5" />}
            >
              Duplicate
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              className="text-danger hover:bg-danger-soft hover:text-danger"
              icon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Delete
            </Button>
            <span className="ml-auto text-[10px] text-muted/60">
              Created {formatDateTime(task.createdAt)}
            </span>
          </div>
        </div>
      </motion.aside>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void confirmDelete()}
        title="Delete this task?"
        description="This cannot be undone. The task and all of its notes and subtasks will be gone."
        confirmLabel="Delete task"
        loading={deleting}
      />
    </>
  );
}
