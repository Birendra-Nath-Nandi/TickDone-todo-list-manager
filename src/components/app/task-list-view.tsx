"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarDays,
  CheckCheck,
  ChevronDown,
  Folder,
  Inbox,
  Layers,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { addDays, format, startOfDay } from "date-fns";
import { useApp } from "./app-provider";
import { QuickAdd } from "./quick-add";
import { TaskRow, DragHandle } from "./task-row";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PRIORITIES, priorityMeta } from "@/lib/constants";
import { dateKey, formatDateGroup, isOverdue } from "@/lib/date";
import { activeForView, completedForView } from "@/lib/task-metrics";
import type { AppView, BootstrapData, Priority, Project, Task } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { parseView } from "@/lib/views";

interface ViewCopy {
  eyebrow: string;
  title: string;
  accent?: string;
  description: string;
  placeholder: string;
}

function getCopy(
  view: AppView,
  project: Project | undefined,
  labelName: string | undefined,
  active: Task[],
  completed: Task[],
): ViewCopy {
  const open = active.length;
  const done = completed.length;
  switch (view.kind) {
    case "today":
      return {
        eyebrow: format(new Date(), "EEEE, MMMM d"),
        title: "Today",
        accent: "in focus",
        description: `${pluralize(open, "task")} for today · ${done} ${done === 1 ? "win" : "wins"} already`,
        placeholder: "What needs doing today?  #label  !high",
      };
    case "upcoming":
      return {
        eyebrow: "The days ahead",
        title: "What's",
        accent: "next",
        description: `${pluralize(open, "task")} scheduled beyond today`,
        placeholder: "Plan something ahead…  tomorrow  at 5pm",
      };
    case "inbox":
      return {
        eyebrow: "Unscheduled",
        title: "Inbox",
        accent: "zero",
        description: `${pluralize(open, "loose end")} waiting for a home`,
        placeholder: "Capture it before it slips…  #idea",
      };
    case "all":
      return {
        eyebrow: "Your workspace",
        title: "Everything",
        accent: "on your plate",
        description: `${open} open · ${done} completed overall`,
        placeholder: "Add anything…  #label  !urgent  friday",
      };
    case "completed":
      return {
        eyebrow: "The archive",
        title: "Wins",
        accent: "worth keeping",
        description: `${pluralize(done, "task")} wrapped up. Look how far you've come.`,
        placeholder: "",
      };
    case "project":
      return {
        eyebrow: project?.emoji ? `${project.emoji}  Project` : "Project",
        title: project?.name ?? "Project",
        description: `${open} open · ${done} completed in this project`,
        placeholder: project ? `Add to ${project.name}…  #label  tomorrow` : "Add a task…",
      };
    case "label":
      return {
        eyebrow: "Label",
        title: labelName ?? "Label",
        description: `${open} open · ${done} completed with this label`,
        placeholder: `Add to ${labelName ?? "this label"}…  !high  tomorrow`,
      };
    default:
      return {
        eyebrow: "Today",
        title: "Today",
        description: "",
        placeholder: "Add a task…",
      };
  }
}

function ProgressRing({ percent, done, total }: { percent: number; done: number; total: number }) {
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="hidden items-center gap-2.5 rounded-2xl border border-border bg-surface px-3.5 py-2 md:flex">
      <svg width="42" height="42" viewBox="0 0 42 42" className="-rotate-90">
        <circle cx="21" cy="21" r={radius} fill="none" stroke="var(--border)" strokeWidth="4" />
        <circle
          cx="21"
          cy="21"
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (percent / 100) * circumference}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
          Today's progress
        </p>
        <p className="mt-0.5 text-[12px] font-semibold tabular-nums">
          {done}/{total} done
        </p>
      </div>
    </div>
  );
}

function FilterMenu({
  priority,
  onChange,
}: {
  priority: Priority | null;
  onChange: (priority: Priority | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const selected = priority !== null ? priorityMeta(priority) : null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-full border bg-surface px-3 text-[12px] font-medium transition-colors",
          selected
            ? "border-accent/40 text-ink"
            : "border-border text-muted hover:border-border-strong hover:text-ink",
        )}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{selected ? selected.label : "Filter"}</span>
        {selected && (
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: selected.color }}
          />
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 5, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.99 }}
            transition={{ duration: 0.13 }}
            className="absolute right-0 top-11 z-40 w-52 overflow-hidden rounded-xl border border-border bg-surface p-1.5 shadow-[var(--shadow-pop)]"
          >
            <p className="px-2.5 pb-1.5 pt-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted">
              Priority
            </p>
            {PRIORITIES.map((item) => (
              <button
                key={item.value}
                type="button"
                role="menuitemradio"
                aria-checked={priority === item.value}
                onClick={() => {
                  onChange(priority === item.value ? null : item.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium transition-colors hover:bg-surface-2",
                  priority === item.value ? "text-ink" : "text-muted",
                )}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
                {priority === item.value && (
                  <CheckCheck className="ml-auto h-3.5 w-3.5 text-accent-strong" />
                )}
              </button>
            ))}
            {priority !== null && (
              <>
                <div className="my-1 h-px bg-border" />
                <button
                  type="button"
                  onClick={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-muted hover:bg-surface-2 hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" /> Clear filter
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SortableTask({
  task,
  project,
  viewKind,
  onOpen,
}: {
  task: Task;
  project?: Project;
  viewKind: AppView["kind"];
  onOpen: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  return (
    <motion.div
      ref={setNodeRef}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
      transition={{ duration: 0.16 }}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 20 : undefined,
        position: isDragging ? "relative" : undefined,
      }}
    >
      <TaskRow
        task={task}
        project={project}
        viewKind={viewKind}
        onOpen={() => onOpen(task.id)}
        isDragging={isDragging}
        dragHandle={<DragHandle listeners={listeners} attributes={attributes} />}
      />
    </motion.div>
  );
}

function PlainTask({
  task,
  project,
  viewKind,
  onOpen,
}: {
  task: Task;
  project?: Project;
  viewKind: AppView["kind"];
  onOpen: (id: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
      transition={{ duration: 0.16 }}
    >
      <TaskRow
        task={task}
        project={project}
        viewKind={viewKind}
        onOpen={() => onOpen(task.id)}
      />
    </motion.div>
  );
}

function EmptyState({
  view,
  hasFilter,
  onClearFilter,
  onAdd,
}: {
  view: AppView["kind"];
  hasFilter: boolean;
  onClearFilter: () => void;
  onAdd: () => void;
}) {
  const copy: Record<string, { title: string; body: string; icon: typeof Sun }> = {
    today: {
      title: "A clean slate",
      body: "Nothing is due today. Enjoy the quiet, or pull something forward and get a head start.",
      icon: Sun,
    },
    upcoming: {
      title: "The horizon is clear",
      body: "No plans ahead yet. Put something on the calendar before the week fills itself.",
      icon: CalendarDays,
    },
    inbox: {
      title: "Inbox zero",
      body: "Every loose end has a home. This is where stray thoughts land before you sort them.",
      icon: Inbox,
    },
    all: {
      title: "Nothing on the list",
      body: "A rare and beautiful thing. Capture the next thing on your mind above.",
      icon: Layers,
    },
    completed: {
      title: "No wins yet",
      body: "Finish something and it lands here — a little archive of momentum.",
      icon: CheckCheck,
    },
    project: {
      title: "A blank page",
      body: "This project is waiting for its first task. What is the smallest next step?",
      icon: Folder,
    },
    label: {
      title: "Nothing tagged yet",
      body: "Add this label to a task, or create a new one here with it already attached.",
      icon: Tag,
    },
  };
  const content = hasFilter
    ? {
        title: "No tasks match",
        body: "Try a different priority, or clear the filter to see everything.",
        icon: SlidersHorizontal,
      }
    : copy[view] ?? copy.all;
  const Icon = content.icon;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-border bg-surface/35 px-6 py-12 text-center sm:py-16">
      <div className="pointer-events-none absolute left-1/2 top-0 h-32 w-64 -translate-x-1/2 rounded-full bg-accent/[0.055] blur-3xl" />
      <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)]">
        <Icon className="h-6 w-6 text-accent-strong" strokeWidth={1.7} />
        <Sparkles className="absolute -right-1.5 -top-1.5 h-4 w-4 text-accent-strong/70" />
      </div>
      <h2 className="relative text-[17px] font-bold tracking-[-0.025em]">{content.title}</h2>
      <p className="relative mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted">
        {content.body}
      </p>
      {hasFilter ? (
        <Button variant="secondary" size="sm" className="relative mt-4" onClick={onClearFilter}>
          Clear filter
        </Button>
      ) : view === "completed" ? (
        <Link
          href="/app/today"
          className="relative mt-4 inline-flex h-9 items-center rounded-full border border-border bg-surface px-4 text-[12.5px] font-semibold text-ink hover:bg-surface-2"
        >
          Go to Today
        </Link>
      ) : (
        <Button variant="secondary" size="sm" className="relative mt-4" onClick={onAdd} icon={<Plus className="h-3.5 w-3.5" />}>
          Capture a task
        </Button>
      )}
    </div>
  );
}

export function TaskListView({ view }: { view: AppView }) {
  const snapshot = useApp();
  const { openTask, reorderTasks, focusQuickAdd, clearCompleted } = snapshot;
  const data: BootstrapData = snapshot.data ?? { user: null as never, projects: [], labels: [], tasks: [] };
  const pathname = usePathname();
  const [priority, setPriority] = useState<Priority | null>(null);
  const [showCompleted, setShowCompleted] = useState(view.kind === "completed");
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    setPriority(null);
    setShowCompleted(view.kind === "completed");
  }, [pathname, view.kind]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!snapshot.data) return null;

  const project =
    view.kind === "project"
      ? data.projects.find((item) => item.id === view.id)
      : undefined;
  const label =
    view.kind === "label"
      ? data.labels.find((item) => item.id === view.id)
      : undefined;

  if (view.kind === "project" && !project) {
    return <MissingEntity type="project" />;
  }
  if (view.kind === "label" && !label) {
    return <MissingEntity type="label" />;
  }

  const allActive = activeForView(data.tasks, view);
  const allCompleted = completedForView(data.tasks, view);
  const active = allActive.filter(
    (task) => priority === null || task.priority === priority,
  );
  const completed = allCompleted.filter(
    (task) => priority === null || task.priority === priority,
  );

  const copy = getCopy(view, project, label?.name, active, completed);
  const projects = new Map(data.projects.map((item) => [item.id, item]));
  const canReorder =
    !["today", "upcoming", "completed"].includes(view.kind) && priority === null;
  const totalForProgress = active.length + completed.length;
  const progress =
    totalForProgress === 0
      ? 0
      : Math.round((completed.length / totalForProgress) * 100);
  const defaultDueAt =
    view.kind === "today"
      ? startOfDay(new Date())
      : view.kind === "upcoming"
        ? addDays(startOfDay(new Date()), 1)
        : null;

  const sorted = sortTasks(active, view);

  const upcomingGroups = (() => {
    if (view.kind !== "upcoming") return [];
    const groups = new Map<string, { date: Date; tasks: Task[] }>();
    for (const task of sorted) {
      if (!task.dueAt) continue;
      const key = dateKey(task.dueAt);
      const existing = groups.get(key);
      if (existing) existing.tasks.push(task);
      else groups.set(key, { date: new Date(task.dueAt), tasks: [task] });
    }
    return [...groups.entries()].sort(
      ([, a], [, b]) => a.date.getTime() - b.date.getTime(),
    );
  })();

  const overdue = view.kind === "today" ? sorted.filter((task) => isOverdue(task)) : [];
  const dueToday =
    view.kind === "today" ? sorted.filter((task) => !isOverdue(task)) : sorted;

  function handleDragEnd(event: DragEndEvent) {
    const { active: dragged, over } = event;
    if (!over || dragged.id === over.id) return;
    const oldIndex = active.findIndex((task) => task.id === dragged.id);
    const newIndex = active.findIndex((task) => task.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(active, oldIndex, newIndex).map((task) => task.id);
    const allOrder = [...data.tasks]
      .sort((a, b) => a.position - b.position)
      .map((task) => task.id);
    const viewIds = new Set(allActive.map((task) => task.id));
    const slots: (string | null)[] = allOrder.map((id) =>
      viewIds.has(id) ? null : id,
    );
    let cursor = 0;
    const fullOrder = slots.map(
      (id) => id ?? reordered[cursor++] ?? "",
    ).filter(Boolean);
    void reorderTasks(fullOrder).catch(() => undefined);
  }

  async function clearAllCompleted() {
    setClearing(true);
    try {
      const count = await clearCompleted();
      toast.success(`${pluralize(count, "task")} cleared from the archive`);
      setClearOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not clear completed tasks.");
    } finally {
      setClearing(false);
    }
  }

  function renderTask(task: Task) {
    return (
      <PlainTask
        key={task.id}
        task={task}
        project={projects.get(task.projectId ?? "")}
        viewKind={view.kind}
        onOpen={openTask}
      />
    );
  }

  function renderSortableTask(task: Task) {
    return (
      <SortableTask
        key={task.id}
        task={task}
        project={projects.get(task.projectId ?? "")}
        viewKind={view.kind}
        onOpen={openTask}
      />
    );
  }

  return (
    <div>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
            {copy.eyebrow}
          </p>
          <h1 className="mt-1.5 text-balance text-[30px] font-bold leading-[1.05] tracking-[-0.045em] sm:text-[38px]">
            {copy.title}
            {copy.accent && (
              <span className="ml-2 font-serif text-[0.92em] font-normal italic tracking-[-0.02em] text-muted">
                {copy.accent}
              </span>
            )}
          </h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            {copy.description}
          </p>
        </div>
        <div className="flex items-center gap-2 pt-1">
          {view.kind === "today" && (
            <ProgressRing
              percent={progress}
              done={completed.length}
              total={totalForProgress}
            />
          )}
          <FilterMenu priority={priority} onChange={setPriority} />
        </div>
      </header>

      {view.kind !== "completed" && (
        <QuickAdd
          defaultProjectId={project?.id ?? null}
          defaultDueAt={defaultDueAt}
          defaultDueHasTime={false}
          defaultLabelIds={label ? [label.id] : undefined}
          placeholder={copy.placeholder}
          className="mb-4"
        />
      )}

      {priority !== null && (
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: priorityMeta(priority).color }}
            />
            {priorityMeta(priority).label} priority
          </span>
          <button
            type="button"
            onClick={() => setPriority(null)}
            className="text-[11px] font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
          >
            Clear
          </button>
        </div>
      )}

      {view.kind === "completed" ? (
        <section>
          <div className="mb-1.5 flex items-center justify-between px-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">
              Completed · {completed.length}
            </p>
            {data.tasks.some((task) => task.completed) && (
              <button
                type="button"
                onClick={() => setClearOpen(true)}
                className="text-[11px] font-medium text-muted transition-colors hover:text-danger"
              >
                Clear archive
              </button>
            )}
          </div>
          {completed.length === 0 ? (
            <EmptyState
              view={view.kind}
              hasFilter={priority !== null}
              onClearFilter={() => setPriority(null)}
              onAdd={focusQuickAdd}
            />
          ) : (
            <div className="space-y-0.5">
              <AnimatePresence initial={false}>
                {completed.map(renderTask)}
              </AnimatePresence>
            </div>
          )}
        </section>
      ) : (
        <>
          {sorted.length === 0 ? (
            <EmptyState
              view={view.kind}
              hasFilter={priority !== null}
              onClearFilter={() => setPriority(null)}
              onAdd={focusQuickAdd}
            />
          ) : view.kind === "today" ? (
            <div className="space-y-5">
              {overdue.length > 0 && (
                <section>
                  <SectionLabel className="text-danger/90">
                    Overdue
                    <span className="ml-1.5 font-mono text-[10px] font-normal tabular-nums text-danger/60">
                      {overdue.length}
                    </span>
                  </SectionLabel>
                  <div className="space-y-0.5">
                    <AnimatePresence initial={false}>
                      {overdue.map(renderTask)}
                    </AnimatePresence>
                  </div>
                </section>
              )}
              {dueToday.length > 0 && (
                <section>
                  <SectionLabel>
                    Today
                    <span className="ml-1.5 font-mono text-[10px] font-normal tabular-nums text-muted/60">
                      {dueToday.length}
                    </span>
                  </SectionLabel>
                  <div className="space-y-0.5">
                    <AnimatePresence initial={false}>
                      {dueToday.map(renderTask)}
                    </AnimatePresence>
                  </div>
                </section>
              )}
            </div>
          ) : view.kind === "upcoming" ? (
            <div className="space-y-6">
              {upcomingGroups.map(([key, group]) => (
                <section key={key}>
                  <div className="flex items-baseline justify-between px-1">
                    <SectionLabel>{formatDateGroup(group.date)}</SectionLabel>
                    <span className="font-mono text-[10px] tabular-nums text-muted/60">
                      {format(group.date, "MMM d")}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <AnimatePresence initial={false}>
                      {group.tasks.map(renderTask)}
                    </AnimatePresence>
                  </div>
                </section>
              ))}
            </div>
          ) : canReorder ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={sorted.map((task) => task.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-0.5">
                  <AnimatePresence initial={false}>
                    {sorted.map(renderSortableTask)}
                  </AnimatePresence>
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            <div className="space-y-0.5">
              <AnimatePresence initial={false}>
                {sorted.map(renderTask)}
              </AnimatePresence>
            </div>
          )}

          {allCompleted.length > 0 && (
            <section className="mt-8">
              <button
                type="button"
                onClick={() => setShowCompleted((value) => !value)}
                aria-expanded={showCompleted}
                className="flex w-full items-center gap-2 rounded-lg px-1 py-1.5 text-left"
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">
                  Completed
                </span>
                <span className="font-mono text-[10px] tabular-nums text-muted/60">
                  {allCompleted.length}
                </span>
                <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink">
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-200",
                      showCompleted && "rotate-180",
                    )}
                  />
                </span>
              </button>
              <AnimatePresence initial={false}>
                {showCompleted && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-0.5 pt-1">
                      {completed.length === 0 ? (
                        <p className="px-3 py-4 text-[12px] text-muted">
                          Nothing completed with this priority.
                        </p>
                      ) : (
                        completed.map(renderTask)
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}
        </>
      )}

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => void clearAllCompleted()}
        title="Clear completed tasks?"
        description="This permanently deletes every completed task in your workspace. Open tasks stay untouched."
        confirmLabel="Clear archive"
        loading={clearing}
      />
    </div>
  );
}

function SectionLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "pb-1.5 pl-1 text-[10px] font-bold uppercase tracking-[0.15em] text-muted",
        className,
      )}
    >
      {children}
    </p>
  );
}

function MissingEntity({ type }: { type: "project" | "label" }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-muted">
        {type === "project" ? <Folder className="h-5 w-5" /> : <Tag className="h-5 w-5" />}
      </div>
      <h1 className="mt-4 text-lg font-bold tracking-[-0.03em]">
        This {type} doesn't exist
      </h1>
      <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-muted">
        It may have been deleted, or the link is out of date.
      </p>
      <Link
        href="/app/today"
        className="mt-4 inline-flex h-9 items-center rounded-full bg-accent px-4 text-[12.5px] font-semibold text-accent-ink"
      >
        Back to Today
      </Link>
    </div>
  );
}

function sortTasks(tasks: Task[], view: AppView) {
  const copy = [...tasks];
  if (view.kind === "today" || view.kind === "upcoming") {
    return copy.sort((a, b) => {
      const aDue = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      if (aDue !== bDue) return aDue - bDue;
      return b.priority - a.priority;
    });
  }
  return copy.sort((a, b) => a.position - b.position);
}
