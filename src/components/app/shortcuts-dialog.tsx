"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useApp } from "./app-provider";

const SHORTCUTS: { group: string; items: { keys: string[]; label: string }[] }[] = [
  {
    group: "Navigation",
    items: [
      { keys: ["⌘", "K"], label: "Open command palette" },
      { keys: ["G", "T"], label: "Go to Today" },
      { keys: ["G", "U"], label: "Go to Upcoming" },
      { keys: ["G", "I"], label: "Go to Inbox" },
      { keys: ["G", "A"], label: "Go to All tasks" },
      { keys: ["G", "C"], label: "Go to Completed" },
      { keys: ["G", "R"], label: "Go to Insights" },
      { keys: ["G", "S"], label: "Go to Settings" },
    ],
  },
  {
    group: "Actions",
    items: [
      { keys: ["N"], label: "New task" },
      { keys: ["Y"], label: "Complete the focused task" },
      { keys: ["Esc"], label: "Close panel or dialog" },
      { keys: ["?"], label: "Show this cheatsheet" },
    ],
  },
];

export function ShortcutsDialog() {
  const { shortcutsOpen, setShortcutsOpen } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!shortcutsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShortcutsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcutsOpen, setShortcutsOpen]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {shortcutsOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.button
            type="button"
            aria-label="Close shortcuts"
            className="absolute inset-0 bg-black/55 backdrop-blur-[6px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShortcutsOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative w-full max-w-md overflow-hidden rounded-[22px] border border-border bg-surface p-5 shadow-[var(--shadow-pop)] sm:p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.03em]">Move at the speed of thought</h2>
                <p className="mt-1 text-[12px] text-muted">
                  A handful of keys, and the app disappears.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 space-y-5">
              {SHORTCUTS.map((group) => (
                <section key={group.group}>
                  <h3 className="mb-2 text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted">
                    {group.group}
                  </h3>
                  <div className="space-y-1">
                    {group.items.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between rounded-lg px-1.5 py-1"
                      >
                        <span className="text-[12.5px] text-muted">{item.label}</span>
                        <span className="flex gap-1">
                          {item.keys.map((key) => (
                            <kbd
                              key={key}
                              className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border bg-surface-2 px-1.5 font-mono text-[10.5px] text-ink"
                            >
                              {key}
                            </kbd>
                          ))}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
