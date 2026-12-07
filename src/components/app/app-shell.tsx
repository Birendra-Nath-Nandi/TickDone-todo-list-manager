"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, RotateCw } from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { useApp } from "./app-provider";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { MobileNav } from "./mobile-nav";
import { TaskDetails } from "./task-details";
import { CommandPalette } from "./command-palette";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { parseView } from "@/lib/views";
import { isEditableTarget } from "@/lib/utils";

function AppLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-bg px-6">
      <div className="relative">
        <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-accent/15" />
        <div className="flex h-16 w-16 items-center justify-center rounded-[22px] border border-border bg-surface shadow-[var(--shadow-card)]">
          <LogoMark size={38} />
        </div>
      </div>
      <div className="text-center">
        <p className="text-[15px] font-semibold tracking-[-0.02em]">
          Getting your day in order…
        </p>
        <p className="mt-1 text-[13px] text-muted">
          One calm workspace, coming right up.
        </p>
      </div>
      <div className="flex gap-1.5">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent"
            style={{ animationDelay: `${dot * 160}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

function AppError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-6">
      <div className="w-full max-w-sm rounded-[24px] border border-border bg-surface p-7 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-danger-soft text-danger">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-bold tracking-[-0.03em]">
          We lost the thread
        </h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          The workspace could not load. Your tasks are safe — try again.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[13px] font-semibold text-accent-ink"
        >
          <RotateCw className="h-3.5 w-3.5" />
          Try again
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data, error, refresh, focusQuickAdd, paletteOpen, setPaletteOpen, selectedTaskId, closeTask, shortcutsOpen, setShortcutsOpen, sidebarOpen, setSidebarOpen } =
    useApp();
  const router = useRouter();
  const pathname = usePathname();
  const view = parseView(pathname || "/app/today");
  const gPrefix = useRef(false);
  const gTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigateTo = useCallback(
    (href: string) => {
      router.push(href);
    },
    [router],
  );

  const startNewTask = useCallback(() => {
    if (view.kind === "insights" || view.kind === "settings") {
      router.push("/app/today");
      window.setTimeout(() => focusQuickAdd(), 220);
    } else {
      focusQuickAdd();
    }
  }, [focusQuickAdd, router, view.kind]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      const editable = isEditableTarget(event.target);

      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(!paletteOpen);
        return;
      }

      if (event.key === "Escape") {
        if (paletteOpen) {
          setPaletteOpen(false);
          return;
        }
        if (shortcutsOpen) {
          setShortcutsOpen(false);
          return;
        }
        if (selectedTaskId) {
          closeTask();
          return;
        }
        if (sidebarOpen) {
          setSidebarOpen(false);
          return;
        }
      }

      if (editable || meta || event.altKey) return;

      if (event.key === "/" ) {
        event.preventDefault();
        setPaletteOpen(true);
        return;
      }

      if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        startNewTask();
        return;
      }

      if (event.key.toLowerCase() === "g") {
        gPrefix.current = true;
        if (gTimer.current) clearTimeout(gTimer.current);
        gTimer.current = setTimeout(() => {
          gPrefix.current = false;
        }, 900);
        return;
      }

      if (gPrefix.current) {
        const key = event.key.toLowerCase();
        const destinations: Record<string, string> = {
          t: "/app/today",
          u: "/app/upcoming",
          i: "/app/inbox",
          a: "/app/all",
          c: "/app/completed",
          s: "/app/settings",
          r: "/app/insights",
        };
        const destination = destinations[key];
        gPrefix.current = false;
        if (gTimer.current) clearTimeout(gTimer.current);
        if (destination) {
          event.preventDefault();
          navigateTo(destination);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    closeTask,
    navigateTo,
    paletteOpen,
    selectedTaskId,
    setPaletteOpen,
    setShortcutsOpen,
    setSidebarOpen,
    shortcutsOpen,
    sidebarOpen,
    startNewTask,
  ]);

  if (error && !(error instanceof Error && "status" in error && error.status === 401)) {
    return <AppError onRetry={() => void refresh()} />;
  }

  if (!data) return <AppLoading />;

  return (
    <div className="min-h-dvh bg-bg">
      <Sidebar />
      <div className="lg:pl-[286px]">
        <Topbar />
        <main className="mx-auto w-full max-w-[1120px] px-4 pb-32 pt-4 sm:px-6 sm:pt-6 lg:px-10 lg:pb-20 lg:pt-8">
          {children}
        </main>
      </div>
      <MobileNav />
      <TaskDetails />
      <CommandPalette />
      <ShortcutsDialog />
    </div>
  );
}
