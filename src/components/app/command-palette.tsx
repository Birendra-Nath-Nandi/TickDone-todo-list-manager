"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCheck,
  CornerDownLeft,
  Folder,
  Inbox,
  Layers,
  Search,
  Settings2,
  Sun,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "./app-provider";
import { formatDue } from "@/lib/date";
import { priorityMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface Item {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  group: string;
  run: () => void | Promise<void>;
}

function score(text: string, query: string) {
  const haystack = text.toLowerCase();
  const needle = query.toLowerCase();
  if (!needle) return 0;
  const index = haystack.indexOf(needle);
  if (index === -1) return -1;
  return index === 0 ? 2 : 1;
}

export function CommandPalette() {
  const {
    data,
    paletteOpen,
    setPaletteOpen,
    openTask,
    setShortcutsOpen,
    focusQuickAdd,
  } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paletteOpen) {
      setQuery("");
      setCursor(0);
    }
  }, [paletteOpen]);

  useEffect(() => {
    if (!paletteOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [paletteOpen]);

  const items: Item[] = [];

  if (data) {
    const go = (href: string) => () => {
      setPaletteOpen(false);
      router.push(href);
      if (pathname === href) window.setTimeout(() => setQuery(""), 0);
    };

    items.push(
      { id: "nav-today", label: "Go to Today", hint: "G then T", icon: <Sun className="h-3.5 w-3.5" />, group: "Navigate", run: go("/app/today") },
      { id: "nav-upcoming", label: "Go to Upcoming", hint: "G then U", icon: <CalendarDays className="h-3.5 w-3.5" />, group: "Navigate", run: go("/app/upcoming") },
      { id: "nav-inbox", label: "Go to Inbox", hint: "G then I", icon: <Inbox className="h-3.5 w-3.5" />, group: "Navigate", run: go("/app/inbox") },
      { id: "nav-all", label: "Go to All tasks", hint: "G then A", icon: <Layers className="h-3.5 w-3.5" />, group: "Navigate", run: go("/app/all") },
      { id: "nav-completed", label: "Go to Completed", hint: "G then C", icon: <CheckCheck className="h-3.5 w-3.5" />, group: "Navigate", run: go("/app/completed") },
      { id: "nav-insights", label: "Go to Insights", hint: "G then R", icon: <BarChart3 className="h-3.5 w-3.5" />, group: "Navigate", run: go("/app/insights") },
      { id: "nav-settings", label: "Go to Settings", hint: "G then S", icon: <Settings2 className="h-3.5 w-3.5" />, group: "Navigate", run: go("/app/settings") },
      {
        id: "action-new",
        label: "New task",
        hint: "N",
        icon: <CornerDownLeft className="h-3.5 w-3.5" />,
        group: "Actions",
        run: () => {
          setPaletteOpen(false);
          if (pathname && /\/(insights|settings)$/.test(pathname)) router.push("/app/today");
          window.setTimeout(() => focusQuickAdd(), 200);
        },
      },
      {
        id: "action-keys",
        label: "Keyboard shortcuts",
        hint: "?",
        icon: <ArrowRight className="h-3.5 w-3.5" />,
        group: "Actions",
        run: () => {
          setPaletteOpen(false);
          setShortcutsOpen(true);
        },
      },
    );

    for (const project of data.projects) {
      items.push({
        id: `project-${project.id}`,
        label: project.name,
        hint: "Project",
        icon: project.emoji ? (
          <span className="text-[12px] leading-none">{project.emoji}</span>
        ) : (
          <Folder className="h-3.5 w-3.5" style={{ color: project.color }} />
        ),
        group: "Projects",
        run: go(`/app/projects/${project.id}`),
      });
    }

    for (const label of data.labels) {
      items.push({
        id: `label-${label.id}`,
        label: label.name,
        hint: "Label",
        icon: <Tag className="h-3.5 w-3.5" style={{ color: label.color }} />,
        group: "Labels",
        run: go(`/app/labels/${label.id}`),
      });
    }

    for (const task of data.tasks.filter((item) => !item.completed)) {
      items.push({
        id: `task-${task.id}`,
        label: task.title,
        hint: formatDue(task) ?? "No date",
        icon: (
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: priorityMeta(task.priority).color }}
          />
        ),
        group: "Tasks",
        run: () => {
          setPaletteOpen(false);
          openTask(task.id);
        },
      });
    }
  }

  const trimmed = query.trim();
  const results = (
    trimmed
      ? items
          .map((item) => ({
            item,
            value: Math.max(score(item.label, trimmed), score(item.group, trimmed) - 1),
          }))
          .filter((entry) => entry.value >= 0)
          .sort((a, b) => b.value - a.value)
          .map((entry) => entry.item)
      : items
  ).slice(0, 40);

  const grouped: { group: string; entries: Item[] }[] = [];
  for (const item of results) {
    const bucket = grouped.find((entry) => entry.group === item.group);
    if (bucket) bucket.entries.push(item);
    else grouped.push({ group: item.group, entries: [item] });
  }
  const flat = grouped.flatMap((bucket) => bucket.entries);

  useEffect(() => {
    if (cursor > flat.length - 1) setCursor(Math.max(0, flat.length - 1));
  }, [flat.length, cursor]);

  async function runItem(item: Item) {
    try {
      await item.run();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That action failed.");
    }
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCursor((value) => (value + 1) % Math.max(flat.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor((value) => (value - 1 + flat.length) % Math.max(flat.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = flat[cursor];
      if (item) void runItem(item);
    } else if (event.key === "Escape") {
      setPaletteOpen(false);
    }
  }

  return createPortal(
    <AnimatePresence>
      {paletteOpen && (
        <div className="fixed inset-0 z-[120] flex items-start justify-center px-4 pt-[12vh] sm:pt-[14vh]">
          <motion.button
            type="button"
            aria-label="Close search"
            className="absolute inset-0 bg-black/55 backdrop-blur-[6px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setPaletteOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, scale: 0.985, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.99, y: -4 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="relative w-full max-w-[560px] overflow-hidden rounded-[20px] border border-border bg-surface shadow-[var(--shadow-pop)]"
          >
            <div className="flex items-center gap-2.5 border-b border-border px-4">
              <Search className="h-4 w-4 shrink-0 text-muted" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search tasks, projects, labels…"
                aria-label="Search"
                className="h-12 min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted/70"
              />
              <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                ESC
              </kbd>
            </div>
            <div ref={listRef} className="scroll-fade max-h-[54vh] overflow-y-auto p-1.5">
              {flat.length === 0 && (
                <div className="px-3 py-8 text-center">
                  <p className="text-[13px] font-medium text-ink">Nothing matched “{trimmed}”</p>
                  <p className="mt-1 text-[11.5px] text-muted">
                    Try a task title, project, or label.
                  </p>
                </div>
              )}
              {grouped.map((bucket) => (
                <div key={bucket.group} className="mb-1">
                  <p className="px-2.5 pb-1 pt-2 text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted/80">
                    {bucket.group}
                  </p>
                  {bucket.entries.map((item) => {
                    const index = flat.indexOf(item);
                    const active = index === cursor;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setCursor(index)}
                        onClick={() => void runItem(item)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-left transition-colors",
                          active ? "bg-surface-2" : "hover:bg-surface-2/60",
                        )}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center">{item.icon}</span>
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">
                          {item.label}
                        </span>
                        {item.hint && (
                          <span className="shrink-0 font-mono text-[10px] text-muted/70">
                            {item.hint}
                          </span>
                        )}
                        {active && (
                          <CornerDownLeft className="h-3 w-3 shrink-0 text-muted" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 border-t border-border px-4 py-2 text-[10px] text-muted/70">
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-border px-1 py-0.5 font-mono">↑</kbd>
                <kbd className="rounded border border-border px-1 py-0.5 font-mono">↓</kbd>
                to move
              </span>
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-border px-1 py-0.5 font-mono">↵</kbd>
                to open
              </span>
              <span className="ml-auto hidden sm:inline">
                {flat.length} result{flat.length === 1 ? "" : "s"}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
