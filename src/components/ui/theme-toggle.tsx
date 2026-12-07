"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const dark = !mounted || resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink",
        className,
      )}
    >
      <Sun
        className={cn(
          "absolute h-[17px] w-[17px] transition-all duration-300",
          dark ? "translate-y-5 rotate-90 opacity-0" : "translate-y-0 rotate-0 opacity-100",
        )}
      />
      <Moon
        className={cn(
          "absolute h-[17px] w-[17px] transition-all duration-300",
          dark ? "translate-y-0 rotate-0 opacity-100" : "-translate-y-5 -rotate-90 opacity-0",
        )}
      />
    </button>
  );
}
