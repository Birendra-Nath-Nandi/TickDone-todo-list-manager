import { cn } from "@/lib/utils";

export function LogoMark({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="none"
        className="drop-shadow-[0_4px_14px_rgba(215,255,63,0.18)]"
      >
        <rect width="32" height="32" rx="10" fill="var(--accent)" />
        <path
          d="M8.8 16.4L13.6 21.2L23.4 10.8"
          stroke="var(--accent-ink)"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({
  size = 30,
  className,
  wordmarkClassName,
}: {
  size?: number;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span
        className={cn(
          "text-[19px] font-extrabold tracking-[-0.045em] text-ink",
          wordmarkClassName,
        )}
      >
        TickDone
      </span>
    </span>
  );
}
