"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  BarChart3,
  CalendarDays,
  CheckCheck,
  Folder,
  Inbox,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Settings2,
  Sun,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "./app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { Logo } from "@/components/ui/logo";
import { Modal } from "@/components/ui/modal";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ACCENT_COLORS } from "@/lib/constants";
import type { AppView, Label, Project } from "@/lib/types";
import { countsForSidebar } from "@/lib/task-metrics";
import { cn, hexToRgba } from "@/lib/utils";
import { isViewActive, parseView } from "@/lib/views";
import { ApiRequestError } from "@/lib/client";

const NAV_ITEMS = [
  { label: "Today", href: "/app/today", icon: Sun, view: { kind: "today" } as AppView },
  { label: "Upcoming", href: "/app/upcoming", icon: CalendarDays, view: { kind: "upcoming" } as AppView },
  { label: "Inbox", href: "/app/inbox", icon: Inbox, view: { kind: "inbox" } as AppView },
  { label: "All tasks", href: "/app/all", icon: Layers, view: { kind: "all" } as AppView },
  { label: "Completed", href: "/app/completed", icon: CheckCheck, view: { kind: "completed" } as AppView },
];

function ProjectDialog({
  open,
  onClose,
  project,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  project: Project | null;
  onCreated?: (project: Project) => void;
}) {
  const { createProject, updateProject } = useApp();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [color, setColor] = useState<string>(ACCENT_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(project?.name ?? "");
    setEmoji(project?.emoji ?? "");
    setColor(project?.color ?? ACCENT_COLORS[0]);
    setError(null);
    setFieldErrors({});
  }, [open, project]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setSaving(true);
    try {
      if (project) {
        await updateProject(project.id, { name, color, emoji: emoji || null });
        toast.success("Project updated");
      } else {
        const created = await createProject({ name, color, emoji: emoji || null });
        toast.success("Project created");
        onCreated?.(created);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the project.");
      if (err instanceof ApiRequestError) setFieldErrors(err.fields ?? {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? "Edit project" : "New project"}
      description={
        project
          ? "A project is a home for a related set of tasks."
          : "Group tasks around a part of your life or work."
      }
    >
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="flex items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border text-2xl"
            style={{ backgroundColor: hexToRgba(color, 0.14) }}
          >
            {emoji || <Folder className="h-5 w-5 text-muted" />}
          </div>
          <div className="flex-1">
            <FieldLabel htmlFor="project-name">Name</FieldLabel>
            <Input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Studio, Health, Side project"
              invalid={Boolean(fieldErrors.name)}
              autoFocus
              maxLength={40}
            />
            <FieldError>{fieldErrors.name}</FieldError>
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="project-emoji">Icon</FieldLabel>
          <Input
            id="project-emoji"
            value={emoji}
            onChange={(event) => setEmoji(event.target.value.slice(0, 4))}
            placeholder="Optional emoji, e.g. 🌱"
            maxLength={4}
          />
        </div>

        <div>
          <FieldLabel>Color</FieldLabel>
          <ColorPicker colors={ACCENT_COLORS} value={color} onChange={setColor} />
        </div>

        {error && !fieldErrors.name && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12px] font-medium text-danger">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {project ? "Save changes" : "Create project"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function LabelDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (label: Label) => void;
}) {
  const { createLabel } = useApp();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(ACCENT_COLORS[3]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setColor(ACCENT_COLORS[3]);
    setError(null);
  }, [open]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const label = await createLabel({ name, color });
      toast.success("Label ready");
      onCreated?.(label);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the label.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New label"
      description="Labels cut across projects. Use them for themes, energy, or context."
      size="sm"
    >
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div>
          <FieldLabel htmlFor="label-name">Name</FieldLabel>
          <Input
            id="label-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. deep work"
            autoFocus
            maxLength={24}
          />
        </div>
        <div>
          <FieldLabel>Color</FieldLabel>
          <ColorPicker colors={ACCENT_COLORS} value={color} onChange={setColor} />
        </div>
        {error && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12px] font-medium text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Create label
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function RowMenu({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Project options"
        className="flex h-6 w-6 items-center justify-center rounded-md text-muted opacity-0 transition-opacity hover:bg-surface-3 hover:text-ink group-hover:opacity-100"
      >
        <MoreHorizontal className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div className="absolute right-0 top-7 z-40 w-36 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-[var(--shadow-pop)]">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-ink hover:bg-surface-2"
          >
            <Pencil className="h-3.5 w-3.5 text-muted" /> Edit project
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-danger hover:bg-danger-soft"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const { data, user, sidebarOpen, setSidebarOpen, focusQuickAdd, deleteProject } =
    useApp();
  const router = useRouter();
  const pathname = usePathname() || "/app/today";
  const view = parseView(pathname);
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (!data || !user) return null;

  const counts = countsForSidebar(data.tasks);

  const openCount = (projectId: string) =>
    data.tasks.filter((task) => !task.completed && task.projectId === projectId).length;
  const labelCount = (labelId: string) =>
    data.tasks.filter(
      (task) => !task.completed && task.labels.some((label) => label.id === labelId),
    ).length;

  const startNewTask = () => {
    setSidebarOpen(false);
    if (view.kind === "insights" || view.kind === "settings") {
      router.push("/app/today");
      window.setTimeout(() => focusQuickAdd(), 220);
    } else {
      focusQuickAdd();
    }
  };

  async function confirmDeleteProject() {
    if (!projectToDelete) return;
    setDeleting(true);
    try {
      await deleteProject(projectToDelete.id);
      toast.success("Project deleted", {
        description: "Its tasks were moved to your Inbox.",
      });
      setProjectToDelete(null);
      router.push("/app/today");
    } catch {
      // The provider reports the error; keep the dialog open for a retry.
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <AnimatePresence>
        {sidebarOpen && (
          <motion.button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[3px] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[286px] flex-col border-r border-border bg-surface transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-[74px] shrink-0 items-center justify-between px-5">
          <Link href="/app/today" aria-label="TickDone home">
            <Logo size={30} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-2 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={startNewTask}
            className="group flex h-10 w-full items-center gap-2 rounded-xl bg-accent px-3 text-[13px] font-bold text-accent-ink shadow-[0_12px_26px_-18px_var(--accent)] transition-all hover:brightness-[1.03] active:scale-[0.99]"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10">
              <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
            </span>
            New task
            <span className="ml-auto rounded border border-black/10 bg-black/5 px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent-ink/60">
              N
            </span>
          </button>
        </div>

        <div className="scroll-fade flex-1 overflow-y-auto px-3 pb-6">
          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const active = isViewActive(view, item.view);
              const count = counts[item.label.toLowerCase().split(" ")[0] as keyof typeof counts];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-surface-2 text-ink"
                      : "text-muted hover:bg-surface-2/70 hover:text-ink",
                  )}
                >
                  <item.icon
                    className={cn("h-4 w-4", active && "text-accent-strong")}
                    strokeWidth={active ? 2.2 : 1.9}
                  />
                  <span>{item.label}</span>
                  {count > 0 && (
                    <span
                      className={cn(
                        "ml-auto font-mono text-[10.5px] tabular-nums",
                        active ? "text-ink" : "text-muted/80",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="my-4 h-px bg-border" />

          <div className="space-y-0.5">
            <Link
              href="/app/insights"
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
                view.kind === "insights"
                  ? "bg-surface-2 text-ink"
                  : "text-muted hover:bg-surface-2/70 hover:text-ink",
              )}
            >
              <BarChart3
                className={cn("h-4 w-4", view.kind === "insights" && "text-accent-strong")}
                strokeWidth={view.kind === "insights" ? 2.2 : 1.9}
              />
              Insights
            </Link>
          </div>

          <section className="mt-6">
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                Projects
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setProjectDialogOpen(true);
                }}
                className="flex h-5 w-5 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                aria-label="New project"
                title="New project"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {data.projects.map((project) => (
                <div key={project.id} className="group relative flex items-center">
                  <Link
                    href={`/app/projects/${project.id}`}
                    onClick={() => setSidebarOpen(false)}
                    className="flex h-8 flex-1 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2/70 hover:text-ink"
                  >
                    {project.emoji ? (
                      <span className="w-4 text-center text-[13px]">{project.emoji}</span>
                    ) : (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                    )}
                    <span className="truncate">{project.name}</span>
                    {openCount(project.id) > 0 && (
                      <span className="ml-auto font-mono text-[10.5px] tabular-nums text-muted/75 group-hover:opacity-0">
                        {openCount(project.id)}
                      </span>
                    )}
                  </Link>
                  <div className="absolute right-1 top-1">
                    <RowMenu
                      onEdit={() => {
                        setEditingProject(project);
                        setProjectDialogOpen(true);
                      }}
                      onDelete={() => setProjectToDelete(project)}
                    />
                  </div>
                </div>
              ))}
              {data.projects.length === 0 && (
                <p className="px-2.5 py-2 text-[12px] leading-relaxed text-muted/70">
                  No projects yet. Create one to give your tasks a home.
                </p>
              )}
            </div>
          </section>

          <section className="mt-6">
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                Labels
              </h2>
              <button
                type="button"
                onClick={() => setLabelDialogOpen(true)}
                className="flex h-5 w-5 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                aria-label="New label"
                title="New label"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {data.labels.map((label) => (
                <Link
                  key={label.id}
                  href={`/app/labels/${label.id}`}
                  onClick={() => setSidebarOpen(false)}
                  className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2/70 hover:text-ink"
                >
                  <Tag className="h-3.5 w-3.5" style={{ color: label.color }} />
                  <span className="truncate">{label.name}</span>
                  {labelCount(label.id) > 0 && (
                    <span className="ml-auto font-mono text-[10.5px] tabular-nums text-muted/75">
                      {labelCount(label.id)}
                    </span>
                  )}
                </Link>
              ))}
              {data.labels.length === 0 && (
                <p className="px-2.5 py-2 text-[12px] text-muted/70">
                  Labels are little shortcuts for your attention.
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="shrink-0 border-t border-border p-3">
          <div className="mb-1 flex items-center justify-between px-1">
            <Link
              href="/app/settings"
              onClick={() => setSidebarOpen(false)}
              className="flex h-8 items-center gap-2 rounded-lg px-2 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Settings2 className="h-4 w-4" /> Settings
            </Link>
            <ThemeToggle />
          </div>
          <Link
            href="/app/settings"
            onClick={() => setSidebarOpen(false)}
            className="mt-1 flex items-center gap-2.5 rounded-xl p-2 transition-colors hover:bg-surface-2"
          >
            <Avatar name={user.name} color={user.avatarColor} size={32} />
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-[12.5px] font-semibold tracking-[-0.01em]">
                {user.name}
              </p>
              <p className="truncate text-[10.5px] text-muted">{user.email}</p>
            </div>
            <Settings2 className="h-3.5 w-3.5 shrink-0 text-muted/60" />
          </Link>
        </div>
      </aside>

      <ProjectDialog
        open={projectDialogOpen}
        onClose={() => setProjectDialogOpen(false)}
        project={editingProject}
        onCreated={(project) => {
          router.push(`/app/projects/${project.id}`);
        }}
      />
      <LabelDialog
        open={labelDialogOpen}
        onClose={() => setLabelDialogOpen(false)}
        onCreated={(label) => {
          router.push(`/app/labels/${label.id}`);
        }}
      />
      <ConfirmDialog
        open={Boolean(projectToDelete)}
        onClose={() => setProjectToDelete(null)}
        onConfirm={() => void confirmDeleteProject()}
        title={`Delete ${projectToDelete?.name ?? "project"}?`}
        description="The project will disappear, but its tasks are not deleted. They move to your Inbox."
        confirmLabel="Delete project"
        loading={deleting}
      />
    </>
  );
}
