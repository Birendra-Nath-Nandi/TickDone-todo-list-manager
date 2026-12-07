import type { InputHTMLAttributes, LabelHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border border-border bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted/70 transition-colors focus:border-accent/70 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:opacity-60";

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={cn(base, "h-11", invalid && "border-danger focus:border-danger focus:ring-danger/10", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(
        base,
        "min-h-24 resize-none py-3 leading-relaxed",
        invalid && "border-danger focus:border-danger focus:ring-danger/10",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function FieldLabel({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.08em] text-muted",
        className,
      )}
      {...props}
    />
  );
}

export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="mt-1.5 text-[12px] font-medium text-danger">{children}</p>;
}
