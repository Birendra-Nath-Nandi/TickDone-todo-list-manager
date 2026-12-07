"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

function isLight(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return true;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

export function ColorPicker({
  colors,
  value,
  onChange,
  className,
}: {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {colors.map((color) => {
        const active = color.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            aria-label={`Use ${color}`}
            aria-pressed={active}
            className={cn(
              "relative flex h-7 w-7 items-center justify-center rounded-full transition-transform hover:scale-110",
              active && "ring-2 ring-ink ring-offset-2 ring-offset-surface",
            )}
            style={{ backgroundColor: color }}
          >
            {active && (
              <Check
                className="h-3.5 w-3.5"
                strokeWidth={3}
                style={{ color: isLight(color) ? "#15170f" : "#ffffff" }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
