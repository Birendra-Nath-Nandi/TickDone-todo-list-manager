"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { ApiRequestError, apiFetch } from "@/lib/client";
import type {
  BootstrapData,
  Label,
  Project,
  SubTask,
  Task,
  TaskInput,
  TaskUpdateInput,
  User,
} from "@/lib/types";

interface ProjectInput {
  name: string;
  color: string;
  emoji?: string | null;
}

interface LabelInput {
  name: string;
  color: string;
}

interface AppContextValue {
  data: BootstrapData | undefined;
  user: User | undefined;
  isLoading: boolean;
  error: unknown;
  refresh: () => Promise<unknown>;
  createTask: (input: TaskInput) => Promise<Task>;
  updateTask: (id: string, patch: TaskUpdateInput) => Promise<Task>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  reorderTasks: (orderedIds: string[]) => Promise<void>;
  createProject: (input: ProjectInput) => Promise<Project>;
  updateProject: (id: string, input: Partial<ProjectInput>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  createLabel: (input: LabelInput) => Promise<Label>;
  deleteLabel: (id: string) => Promise<void>;
  updateProfile: (input: { name: string; avatarColor: string }) => Promise<void>;
  changePassword: (input: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<void>;
  clearCompleted: () => Promise<number>;
  selectedTaskId: string | null;
  openTask: (id: string) => void;
  closeTask: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  quickAddSignal: number;
  focusQuickAdd: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function tempId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2)}`;
}

function messageFor(error: unknown) {
  return error instanceof ApiRequestError
    ? error.message
    : "Something went wrong. Please try again.";
}

function nextPosition(tasks: Task[]) {
  return tasks.reduce((max, task) => Math.max(max, task.position), -1) + 1;
}

function buildOptimisticSubTasks(
  subTasks: { id?: string; title: string; completed?: boolean }[] | undefined,
): SubTask[] {
  return (subTasks ?? []).map((subTask, index) => ({
    id: subTask.id ?? tempId("sub"),
    title: subTask.title,
    completed: subTask.completed ?? false,
    position: index,
  }));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, error, isLoading, mutate } = useSWR<BootstrapData>(
    "/api/bootstrap",
    (url: string) => apiFetch<BootstrapData>(url),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
      keepPreviousData: true,
    },
  );

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickAddSignal, setQuickAddSignal] = useState(0);

  useEffect(() => {
    if (error instanceof ApiRequestError && error.status === 401) {
      const next = encodeURIComponent(pathname || "/app/today");
      router.replace(`/login?next=${next}`);
    }
  }, [error, pathname, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const refresh = useCallback(() => mutate(), [mutate]);

  const createTask = useCallback(
    async (input: TaskInput) => {
      const optimisticId = tempId("task");
      const now = new Date().toISOString();
      const labels = (data?.labels ?? []).filter((label) =>
        (input.labelIds ?? []).includes(label.id),
      );
      const optimisticTask: Task = {
        id: optimisticId,
        title: input.title,
        notes: input.notes ?? "",
        priority: input.priority ?? 0,
        completed: false,
        completedAt: null,
        dueAt: input.dueAt ?? null,
        dueHasTime: input.dueHasTime ?? false,
        position: nextPosition(data?.tasks ?? []),
        projectId: input.projectId ?? null,
        createdAt: now,
        updatedAt: now,
        labels,
        subTasks: buildOptimisticSubTasks(input.subTasks),
      };

      let created: Task | undefined;

      try {
        await mutate(
          async (current) => {
            const result = await apiFetch<{ task: Task }>("/api/tasks", {
              method: "POST",
              body: JSON.stringify(input),
            });
            created = result.task;
            if (!current) return current;
            return {
              ...current,
              tasks: [
                ...current.tasks.filter((task) => task.id !== optimisticId),
                result.task,
              ],
            };
          },
          {
            optimisticData: (current) =>
              current
                ? { ...current, tasks: [...current.tasks, optimisticTask] }
                : (current as unknown as BootstrapData),
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        throw error;
      }

      if (!created) throw new Error("The task was not returned by the server.");
      return created;
    },
    [data?.labels, data?.tasks, mutate],
  );

  const updateTask = useCallback(
    async (id: string, patch: TaskUpdateInput) => {
      let updated: Task | undefined;
      const now = new Date().toISOString();

      try {
        await mutate(
          async (current) => {
            const result = await apiFetch<{ task: Task }>(`/api/tasks/${id}`, {
              method: "PATCH",
              body: JSON.stringify(patch),
            });
            updated = result.task;
            if (!current) return current;
            return {
              ...current,
              tasks: current.tasks.map((task) =>
                task.id === id ? result.task : task,
              ),
            };
          },
          {
            optimisticData: (current) => {
              if (!current) return current as unknown as BootstrapData;
              return {
                ...current,
                tasks: current.tasks.map((task) => {
                  if (task.id !== id) return task;
                  const labels =
                    patch.labelIds !== undefined
                      ? current.labels.filter((label) =>
                          patch.labelIds?.includes(label.id),
                        )
                      : task.labels;
                  return {
                    ...task,
                    ...(patch.title !== undefined ? { title: patch.title } : {}),
                    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
                    ...(patch.priority !== undefined
                      ? { priority: patch.priority }
                      : {}),
                    ...(patch.dueAt !== undefined ? { dueAt: patch.dueAt } : {}),
                    ...(patch.dueHasTime !== undefined
                      ? { dueHasTime: patch.dueHasTime }
                      : {}),
                    ...(patch.projectId !== undefined
                      ? { projectId: patch.projectId }
                      : {}),
                    ...(patch.subTasks !== undefined
                      ? { subTasks: buildOptimisticSubTasks(patch.subTasks) }
                      : {}),
                    labels,
                    updatedAt: now,
                  };
                }),
              };
            },
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        toast.error(messageFor(error));
        throw error;
      }

      if (!updated) throw new Error("The task was not returned by the server.");
      return updated;
    },
    [mutate],
  );

  const toggleTask = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      try {
        await mutate(
          async (current) => {
            const result = await apiFetch<{ task: Task }>(`/api/tasks/${id}/toggle`, {
              method: "POST",
            });
            if (!current) return current;
            return {
              ...current,
              tasks: current.tasks.map((task) =>
                task.id === id ? result.task : task,
              ),
            };
          },
          {
            optimisticData: (current) =>
              current
                ? {
                    ...current,
                    tasks: current.tasks.map((task) =>
                      task.id === id
                        ? {
                            ...task,
                            completed: !task.completed,
                            completedAt: task.completed ? null : now,
                          }
                        : task,
                    ),
                  }
                : (current as unknown as BootstrapData),
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        toast.error(messageFor(error));
        throw error;
      }
    },
    [mutate],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      try {
        await mutate(
          async (current) => {
            await apiFetch<{ ok: boolean }>(`/api/tasks/${id}`, { method: "DELETE" });
            if (!current) return current;
            return {
              ...current,
              tasks: current.tasks.filter((task) => task.id !== id),
            };
          },
          {
            optimisticData: (current) =>
              current
                ? {
                    ...current,
                    tasks: current.tasks.filter((task) => task.id !== id),
                  }
                : (current as unknown as BootstrapData),
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        toast.error(messageFor(error));
        throw error;
      }
    },
    [mutate],
  );

  const reorderTasks = useCallback(
    async (orderedIds: string[]) => {
      const applyOrder = (current: BootstrapData) => {
        const byId = new Map(current.tasks.map((task) => [task.id, task]));
        const ordered = orderedIds
          .map((id) => byId.get(id))
          .filter((task): task is Task => Boolean(task))
          .map((task, index) => ({ ...task, position: index }));
        const rest = current.tasks
          .filter((task) => !orderedIds.includes(task.id))
          .map((task, index) => ({ ...task, position: ordered.length + index }));
        return { ...current, tasks: [...ordered, ...rest] };
      };

      try {
        await mutate(
          async (current) => {
            await apiFetch<{ ok: boolean }>("/api/tasks/order", {
              method: "PUT",
              body: JSON.stringify({ ids: orderedIds }),
            });
            return current ? applyOrder(current) : current;
          },
          {
            optimisticData: (current) =>
              current ? applyOrder(current) : (current as unknown as BootstrapData),
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        toast.error(
          error instanceof ApiRequestError
            ? error.message
            : "Could not save the new order.",
        );
        throw error;
      }
    },
    [mutate],
  );

  const createProject = useCallback(
    async (input: ProjectInput) => {
      const result = await apiFetch<{ project: Project }>("/api/projects", {
        method: "POST",
        body: JSON.stringify(input),
      });
      await mutate(
        (current) =>
          current
            ? { ...current, projects: [...current.projects, result.project] }
            : current,
        { revalidate: false },
      );
      return result.project;
    },
    [mutate],
  );

  const updateProject = useCallback(
    async (id: string, input: Partial<ProjectInput>) => {
      try {
        await mutate(
          async (current) => {
            const result = await apiFetch<{ project: Project }>(`/api/projects/${id}`, {
              method: "PATCH",
              body: JSON.stringify(input),
            });
            if (!current) return current;
            return {
              ...current,
              projects: current.projects.map((project) =>
                project.id === id ? result.project : project,
              ),
            };
          },
          {
            optimisticData: (current) =>
              current
                ? {
                    ...current,
                    projects: current.projects.map((project) =>
                      project.id === id ? { ...project, ...input } : project,
                    ),
                  }
                : (current as unknown as BootstrapData),
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        toast.error(messageFor(error));
        throw error;
      }
    },
    [mutate],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      try {
        await mutate(
          async (current) => {
            await apiFetch<{ ok: boolean }>(`/api/projects/${id}`, {
              method: "DELETE",
            });
            if (!current) return current;
            return {
              ...current,
              projects: current.projects.filter((project) => project.id !== id),
              tasks: current.tasks.map((task) =>
                task.projectId === id ? { ...task, projectId: null } : task,
              ),
            };
          },
          {
            optimisticData: (current) =>
              current
                ? {
                    ...current,
                    projects: current.projects.filter((project) => project.id !== id),
                    tasks: current.tasks.map((task) =>
                      task.projectId === id ? { ...task, projectId: null } : task,
                    ),
                  }
                : (current as unknown as BootstrapData),
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        toast.error(messageFor(error));
        throw error;
      }
    },
    [mutate],
  );

  const createLabel = useCallback(
    async (input: LabelInput) => {
      const result = await apiFetch<{ label: Label }>("/api/labels", {
        method: "POST",
        body: JSON.stringify(input),
      });
      await mutate(
        (current) => {
          if (!current) return current;
          const exists = current.labels.some((label) => label.id === result.label.id);
          return {
            ...current,
            labels: exists
              ? current.labels
              : [...current.labels, result.label].sort((a, b) =>
                  a.name.localeCompare(b.name),
                ),
          };
        },
        { revalidate: false },
      );
      return result.label;
    },
    [mutate],
  );

  const deleteLabel = useCallback(
    async (id: string) => {
      try {
        await mutate(
          async (current) => {
            await apiFetch<{ ok: boolean }>(`/api/labels/${id}`, { method: "DELETE" });
            if (!current) return current;
            return {
              ...current,
              labels: current.labels.filter((label) => label.id !== id),
              tasks: current.tasks.map((task) => ({
                ...task,
                labels: task.labels.filter((label) => label.id !== id),
              })),
            };
          },
          {
            optimisticData: (current) =>
              current
                ? {
                    ...current,
                    labels: current.labels.filter((label) => label.id !== id),
                    tasks: current.tasks.map((task) => ({
                      ...task,
                      labels: task.labels.filter((label) => label.id !== id),
                    })),
                  }
                : (current as unknown as BootstrapData),
            rollbackOnError: true,
            revalidate: false,
            populateCache: true,
          },
        );
      } catch (error) {
        toast.error(messageFor(error));
        throw error;
      }
    },
    [mutate],
  );

  const updateProfile = useCallback(
    async (input: { name: string; avatarColor: string }) => {
      const result = await apiFetch<{ user: User }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      await mutate(
        (current) => (current ? { ...current, user: result.user } : current),
        { revalidate: false },
      );
    },
    [mutate],
  );

  const changePassword = useCallback(
    async (input: { currentPassword: string; newPassword: string }) => {
      await apiFetch<{ ok: boolean }>("/api/me/password", {
        method: "PATCH",
        body: JSON.stringify(input),
      });
    },
    [],
  );

  const clearCompleted = useCallback(async () => {
    const result = await apiFetch<{ count: number }>("/api/tasks/completed", {
      method: "DELETE",
    });
    await mutate(
      (current) =>
        current
          ? {
              ...current,
              tasks: current.tasks.filter((task) => !task.completed),
            }
          : current,
      { revalidate: false },
    );
    return result.count;
  }, [mutate]);

  const openTask = useCallback((id: string) => setSelectedTaskId(id), []);
  const closeTask = useCallback(() => setSelectedTaskId(null), []);
  const focusQuickAdd = useCallback(
    () => setQuickAddSignal((signal) => signal + 1),
    [],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      user: data?.user,
      isLoading: !data && !error,
      error,
      refresh,
      createTask,
      updateTask,
      toggleTask,
      deleteTask,
      reorderTasks,
      createProject,
      updateProject,
      deleteProject,
      createLabel,
      deleteLabel,
      updateProfile,
      changePassword,
      clearCompleted,
      selectedTaskId,
      openTask,
      closeTask,
      paletteOpen,
      setPaletteOpen,
      shortcutsOpen,
      setShortcutsOpen,
      sidebarOpen,
      setSidebarOpen,
      quickAddSignal,
      focusQuickAdd,
    }),
    [
      data,
      error,
      refresh,
      createTask,
      updateTask,
      toggleTask,
      deleteTask,
      reorderTasks,
      createProject,
      updateProject,
      deleteProject,
      createLabel,
      deleteLabel,
      updateProfile,
      changePassword,
      clearCompleted,
      selectedTaskId,
      openTask,
      closeTask,
      paletteOpen,
      shortcutsOpen,
      sidebarOpen,
      quickAddSignal,
      focusQuickAdd,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}
