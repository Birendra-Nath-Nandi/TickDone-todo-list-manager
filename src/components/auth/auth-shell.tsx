import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Logo, LogoMark } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function AuthShell({
  title,
  accent,
  description,
  children,
  footer,
}: {
  title: string;
  accent?: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-20%,rgba(215,255,63,0.10),transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(var(--grid)_1px,transparent_1px),linear-gradient(90deg,var(--grid)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(80%_60%_at_50%_0%,black,transparent)]" />

      <header className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-8">
        <Link href="/" aria-label="TickDone home" className="flex items-center gap-2">
          <Logo size={28} />
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/about"
            className="hidden h-9 items-center rounded-full px-3 text-[12px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
          >
            About
          </Link>
          <Link
            href="/"
            className="hidden h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the site
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-[420px]">
          <div className="relative overflow-hidden rounded-[26px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent" />
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-2">
                <LogoMark size={24} />
              </div>
              <div className="min-w-0">
                <h1 className="text-[20px] font-bold leading-tight tracking-[-0.035em]">
                  {title}
                  {accent && (
                    <span className="ml-1.5 font-serif font-normal italic tracking-[-0.02em] text-muted">
                      {accent}
                    </span>
                  )}
                </h1>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{description}</p>
              </div>
            </div>
            {children}
          </div>
          {footer && <div className="mt-4 text-center">{footer}</div>}
          <p className="mt-6 flex items-center justify-center gap-1.5 text-[10.5px] text-muted/60">
            <Sparkles className="h-3 w-3" />
            Built for people who finish things.
          </p>
        </div>
      </main>
    </div>
  );
}
