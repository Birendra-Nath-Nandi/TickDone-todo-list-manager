import { cn, initials } from "@/lib/utils";

function textColor(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#15170f";
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#15170f" : "#ffffff";
}

export function Avatar({
  name,
  color = "#D7FF3F",
  size = 32,
  className,
}: {
  name: string;
  color?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold tracking-[-0.02em]",
        className,
      )}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        color: textColor(color),
        fontSize: Math.max(10, size * 0.36),
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
