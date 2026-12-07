export type Priority = 0 | 1 | 2 | 3 | 4;

export type ViewKind =
  | "today"
  | "upcoming"
  | "inbox"
  | "all"
  | "completed"
  | "insights"
  | "settings"
  | "project"
  | "label";

export interface AppView {
  kind: ViewKind;
  id?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  emoji: string | null;
  position: number;
  createdAt: string;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  position: number;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  completed: boolean;
  completedAt: string | null;
  dueAt: string | null;
  dueHasTime: boolean;
  position: number;
  projectId: string | null;
  createdAt: string;
  updatedAt: string;
  labels: Label[];
  subTasks: SubTask[];
}

export interface BootstrapData {
  user: User;
  projects: Project[];
  labels: Label[];
  tasks: Task[];
}

export interface TaskInput {
  title: string;
  notes?: string;
  priority?: Priority;
  dueAt?: string | null;
  dueHasTime?: boolean;
  projectId?: string | null;
  labelIds?: string[];
  subTasks?: { title: string; completed?: boolean }[];
}

export interface SubTaskInput {
  id?: string;
  title: string;
  completed?: boolean;
}

export interface TaskUpdateInput {
  title?: string;
  notes?: string;
  priority?: Priority;
  dueAt?: string | null;
  dueHasTime?: boolean;
  projectId?: string | null;
  labelIds?: string[];
  subTasks?: SubTaskInput[];
}
