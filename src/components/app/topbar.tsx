"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { format } from "date-fns";
import { Menu, Search } from "lucide-react";
import { useApp } from "./app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Kbd } from "@/components/ui/kbd";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { parseView } from "@/lib/views";

function titleFor(pathname: string, projects: { id: string; name: string }[], labels: { id: string; name: string }[]) {
  const view = parseView(pathname);
  switch (view.kind) {
    case "today":
      return "Today";
    case "upcoming":
      return "Upcoming";
    case "inbox":
      return "Inbox";
    case "all":
      return "All tasks";
    case "completed":
      return "Completed";
    case "insights":
      return "Insights";
    case "settings":
      return "Settings";
    case "project":
      return projects.find((project) => project.id === view.id)?.name ?? "Project";
    case "label":
      return labels.find((label) => label.id === view.id)?.name ?? "Label";
    default:
      return "Today";
  }
}

export function Topbar() {
  const { data, user, setPaletteOpen, setSidebarOpen } = useApp();
  const pathname = usePathname() || "/app/today";
  if (!data || !user) return null;
  const title = titleFor(pathname, data.projects, data.labels);

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-bg/82 backdrop-blur-2xl">
      <div className="flex h-[62px] items-center gap-3 px-4 sm:px-6 lg:h-[68px] lg:px-10">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>

        <div className="min-w-0">
          <p className="hidden text-[9.5px] font-bold uppercase tracking-[0.2em] text-muted/80 sm:block">
            Workspace
          </p>
          <div className="flex items-baseline gap-2.5">
            <h1 className="truncate text-[14px] font-semibold tracking-[-0.02em] sm:text-[14.5px]">
              {title}
            </h1>
            <span className="hidden text-[11px] text-muted/60 md:inline">
              {format(new Date(), "EEE, MMM d")}
            </span>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 items-center gap-2 rounded-full border border-border bg-surface px-3 text-[12px] font-medium text-muted transition-colors hover:border-border-strong hover:text-ink sm:flex"
            aria-label="Search everything"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <Kbd className="ml-2">⌘K</Kbd>
          </button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:hidden"
            aria-label="Search everything"
          >
            <Search className="h-[17px] w-[17px]" />
          </button>
          <ThemeToggle />
          <Link
            href="/app/settings"
            aria-label="Open settings"
            className="ml-0.5 rounded-full ring-offset-2 ring-offset-bg transition-shadow hover:ring-2 hover:ring-accent/50"
          >
            <Avatar name={user.name} color={user.avatarColor} size={30} />
          </Link>
        </div>
      </div>
    </header>
  );
}
