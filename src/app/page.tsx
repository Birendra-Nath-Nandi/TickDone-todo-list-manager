import Link from "next/link";
import {
  ArrowRight,
  Command,
  GripVertical,
  Layers,
  LineChart,
  Sparkles,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export const metadata = {
  title: { absolute: "TickDone — the todo app you actually finish with" },
  description:
    "A fast, keyboard-first task manager with projects, labels, subtasks, insights and a command palette. Free and open source.",
};

const FEATURES = [
  {
    icon: Command,
    title: "Command palette",
    body: "Hit ⌘K and jump to any task, project or label without touching the mouse.",
  },
  {
    icon: Zap,
    title: "Quick add that parses",
    body: "Type `Pay rent tomorrow 9am #home !high` and TickDone fills in the date, project, label and priority.",
  },
  {
    icon: GripVertical,
    title: "Drag to prioritise",
    body: "Reorder with a flick. Your list, your order, saved instantly.",
  },
  {
    icon: Layers,
    title: "Projects & labels",
    body: "Group work into projects, slice it with labels — across every view.",
  },
  {
    icon: LineChart,
    title: "Insights, not guilt",
    body: "Streaks, weekly rhythm and where the work really sits. Quietly useful.",
  },
  {
    icon: Sparkles,
    title: "Feels alive",
    body: "Subtle motion everywhere. Optimistic updates, so nothing waits on the network.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(90%_60%_at_50%_0%,rgba(215,255,63,0.13),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.4] [background-image:linear-gradient(var(--grid)_1px,transparent_1px),linear-gradient(90deg,var(--grid)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_50%_at_50%_0%,black,transparent)]" />

      <header className="relative z-10 mx-auto flex max-w-5xl items-center gap-3 px-4 py-5 sm:px-6">
        <Logo size={30} />
        <nav className="ml-auto flex items-center gap-1.5">
          <a
            href="#features"
            className="hidden h-9 items-center rounded-full px-3 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
          >
            Features
          </a>
          <Link
            href="/about"
            className="hidden h-9 items-center rounded-full px-3 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
          >
            About
          </Link>
          <ThemeToggle />
          <Link
            href="/login"
            className="flex h-9 items-center rounded-full px-3.5 text-[12.5px] font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[12.5px] font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Start free
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      <main className="relative z-10">
        <section className="mx-auto max-w-4xl px-4 pt-10 pb-16 text-center sm:px-6 sm:pt-16">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold text-muted">
            <Sparkles className="h-3 w-3 text-accent-strong" />
            v2 · rebuilt from scratch
          </span>
          <h1 className="mt-6 text-[40px] font-bold leading-[0.98] tracking-[-0.05em] sm:text-[68px]">
            The todo app
            <br />
            you actually
            <span className="ml-2 font-serif font-normal italic tracking-[-0.02em] text-muted">
              finish
            </span>
            <span className="text-accent-strong">.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-[14px] leading-relaxed text-muted sm:text-[15px]">
            Projects, labels, subtasks, a command palette and a quick-add that
            understands you. Small enough to trust, sharp enough to keep.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <Link
              href="/register"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-7 text-[14.5px] font-semibold text-accent-ink shadow-[0_20px_40px_-22px_var(--accent)] transition-transform active:scale-[0.985] sm:w-auto"
            >
              Create your workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-7 text-[14.5px] font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-2 sm:w-auto"
            >
              Try the live demo
            </Link>
          </div>
          <p className="mt-3.5 font-mono text-[10.5px] text-muted/70">
            No credit card. No trial. It is just a good list.
          </p>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <div className="overflow-hidden rounded-[24px] border border-border bg-surface shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
              <span className="h-2 w-2 rounded-full bg-accent" />
              <span className="text-[11px] font-semibold text-muted">Today</span>
              <span className="ml-auto font-mono text-[10px] text-muted/60">⌘K</span>
            </div>
            <ul className="divide-y divide-border">
              {[
                { title: "Ship the onboarding flow", meta: "Work · Today", done: false },
                { title: "Reply to Mira about the pricing page", meta: "Inbox · Today", done: false },
                { title: "Draft the weekly update", meta: "Studio · Tomorrow", done: false },
                { title: "Morning run, 5k", meta: "Personal · Done", done: true },
              ].map((row) => (
                <li key={row.title} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className={
                      row.done
                        ? "flex h-5 w-5 items-center justify-center rounded-[7px] bg-accent text-accent-ink"
                        : "h-5 w-5 rounded-[7px] border border-border-strong"
                    }
                  >
                    {row.done && (
                      <svg viewBox="0 0 16 16" className="h-3 w-3">
                        <path
                          d="M3 8.5L6 11.5L13 3.5"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <span
                    className={
                      row.done
                        ? "min-w-0 flex-1 truncate text-[13px] text-muted line-through"
                        : "min-w-0 flex-1 truncate text-[13px] font-medium text-ink"
                    }
                  >
                    {row.title}
                  </span>
                  <span className="shrink-0 text-[10.5px] text-muted/70">{row.meta}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
            Everything, nothing extra
          </h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-accent-strong">
                  <feature.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-[13.5px] font-semibold tracking-[-0.02em]">
                  {feature.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{feature.body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 text-[11px] text-muted">
          <Logo size={20} wordmarkClassName="text-[13px]" />
          <span className="font-mono text-[10px] text-muted/60">v2</span>
          <span className="ml-auto flex items-center gap-3">
            <Link href="/about" className="hover:text-ink">About</Link>
            <Link href="/login" className="hover:text-ink">Sign in</Link>
            <Link href="/register" className="hover:text-ink">Create account</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
