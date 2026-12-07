import type { AppView } from "./types";

export function parseView(pathname: string): AppView {
  const segments = pathname
    .replace(/^\/app\/?/, "")
    .split("/")
    .filter(Boolean);

  const [first, second] = segments;
  if (!first) return { kind: "today" };

  switch (first) {
    case "today":
    case "upcoming":
    case "inbox":
    case "all":
    case "completed":
    case "insights":
    case "settings":
      return { kind: first };
    case "projects":
      return second ? { kind: "project", id: second } : { kind: "all" };
    case "labels":
      return second ? { kind: "label", id: second } : { kind: "all" };
    default:
      return { kind: "today" };
  }
}

export function viewHref(view: AppView) {
  switch (view.kind) {
    case "project":
      return `/app/projects/${view.id}`;
    case "label":
      return `/app/labels/${view.id}`;
    default:
      return `/app/${view.kind}`;
  }
}

export function isViewActive(current: AppView, target: AppView) {
  if (current.kind !== target.kind) return false;
  if (
    (current.kind === "project" || current.kind === "label") &&
    current.id !== target.id
  ) {
    return false;
  }
  return true;
}
