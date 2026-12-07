"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-ink shadow-[0_14px_30px_-18px_var(--accent)] hover:brightness-[1.04] active:brightness-95",
  secondary:
    "border border-border bg-surface text-ink hover:border-border-strong hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  danger:
    "bg-danger text-white hover:brightness-105 active:brightness-95",
  subtle: "bg-surface-2 text-ink hover:bg-surface-3",
};

const sizes: Record<Size, string> = {
  sm: "h-9 gap-1.5 rounded-full px-3.5 text-[13px]",
  md: "h-10 gap-2 rounded-full px-4 text-[13.5px]",
  lg: "h-12 gap-2.5 rounded-full px-6 text-[14.5px]",
  icon: "h-10 w-10 rounded-full p-0",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-semibold tracking-[-0.01em] transition-all duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}
