"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, CalendarDays, Inbox, Plus, Sun } from "lucide-react";
import { useApp } from "./app-provider";
import { cn } from "@/lib/utils";
import { parseView } from "@/lib/views";

const ITEMS = [
  { label: "Today", href: "/app/today", icon: Sun, kind: "today" },
  { label: "Upcoming", href: "/app/upcoming", icon: CalendarDays, kind: "upcoming" },
  { label: "Inbox", href: "/app/inbox", icon: Inbox, kind: "inbox" },
  { label: "Insights", href: "/app/insights", icon: BarChart3, kind: "insights" },
];

export function MobileNav() {
  const { data, focusQuickAdd } = useApp();
  const pathname = usePathname() || "/app/today";
  const router = useRouter();
  const view = parseView(pathname);

  if (!data) return null;

  const addTask = () => {
    if (view.kind === "insights" || view.kind === "settings") {
      router.push("/app/today");
      window.setTimeout(() => focusQuickAdd(), 220);
    } else {
      focusQuickAdd();
    }
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/92 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 backdrop-blur-2xl lg:hidden"
      aria-label="Primary navigation"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center px-3">
        {ITEMS.slice(0, 2).map((item) => (
          <MobileLink key={item.href} item={item} active={view.kind === item.kind} />
        ))}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={addTask}
            aria-label="New task"
            className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)] ring-4 ring-bg transition-transform active:scale-95"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>
        {ITEMS.slice(2).map((item) => (
          <MobileLink key={item.href} item={item} active={view.kind === item.kind} />
        ))}
      </div>
    </nav>
  );
}

function MobileLink({
  item,
  active,
}: {
  item: (typeof ITEMS)[number];
  active: boolean;
}) {
  return (
    <Link
      href={item.href}
      className={cn(
        "flex flex-col items-center gap-1 rounded-xl py-1.5 text-[9.5px] font-semibold tracking-[0.01em] transition-colors",
        active ? "text-ink" : "text-muted hover:text-ink",
      )}
    >
      <item.icon
        className={cn("h-[19px] w-[19px]", active && "text-accent-strong")}
        strokeWidth={active ? 2.3 : 1.9}
      />
      <span>{item.label}</span>
    </Link>
  );
}
