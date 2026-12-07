import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cpu,
  GitBranch,
  LayoutGrid,
  ShieldCheck,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export const metadata = {
  title: { absolute: "About — TickDone" },
  description:
    "TickDone began as an internship project by seven students from Mallabhum Institute of Technology. Now it is a rebuilt, open-source task manager.",
};

const REPO = "https://github.com/Birendra-Nath-Nandi/TickDone-todo-list-manager";

const TEAM = [
  { name: "Birendra Nath Nandi", role: "Team Leader · v2 rebuild" },
  { name: "Soumyadeep Chatterjee", role: "Team Member" },
  { name: "Soumyadeb Chakraborty", role: "Team Member" },
  { name: "Pranay Dey", role: "Team Member" },
  { name: "Subhadip Dey", role: "Team Member" },
  { name: "Subhadeep Patra", role: "Team Member" },
  { name: "Swadesh Nemo", role: "Team Member" },
];

const TIMELINE = [
  {
    tag: "2025 · v1",
    title: "A PHP & MySQL internship project",
    body: "Built by a team of BTech third-year students from the Department of Computer Science & Engineering at Mallabhum Institute of Technology, as the final project of a three-month PHP & MySQL internship course. Sign-up, email verification, sessions, password reset, projects and a details panel — all in plain PHP.",
  },
  {
    tag: "2026 · archive",
    title: "The original, kept intact",
    body: "Rather than delete it, v1 moved to a branch of its own — same repository, its own README, its own history — so the work is still readable and runnable.",
  },
  {
    tag: "2026 · v2",
    title: "Rebuilt from scratch",
    body: "The same idea, rewritten as a typed Next.js application with Prisma and SQLite: a keyboard-first shell, a command palette, quick add that parses plain language, drag-to-reorder lists and an insights page.",
  },
];

const PRINCIPLES = [
  {
    icon: GitBranch,
    title: "One repository, two lives",
    body: "main holds the Next.js rewrite. archive/php-v1 holds the untouched PHP version. Both stay browsable.",
  },
  {
    icon: Cpu,
    title: "Nothing to configure",
    body: "SQLite by default, sessions in the database, no external services to sign up for. `npm run db:reset` and you are running.",
  },
  {
    icon: LayoutGrid,
    title: "No UI kit",
    body: "Every component, animation and API handler is written here, so the whole app can be read end to end.",
  },
  {
    icon: ShieldCheck,
    title: "Quietly careful",
    body: "Hashed session tokens, bcrypt hashes, same-origin checks on mutations and rate limiting on the auth routes.",
  },
];

const STACK = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Tailwind CSS 4",
  "Prisma 7",
  "SQLite",
  "Zod",
  "Motion",
];

export default function AboutPage() {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(90%_60%_at_50%_0%,rgba(215,255,63,0.13),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.4] [background-image:linear-gradient(var(--grid)_1px,transparent_1px),linear-gradient(90deg,var(--grid)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_50%_at_50%_0%,black,transparent)]" />

      <header className="relative z-10 mx-auto flex max-w-5xl items-center gap-3 px-4 py-5 sm:px-6">
        <Link href="/" aria-label="TickDone home" className="flex items-center gap-2">
          <Logo size={30} />
        </Link>
        <nav className="ml-auto flex items-center gap-1.5">
          <Link
            href="/"
            className="hidden h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the site
          </Link>
          <ThemeToggle />
          <Link
            href="/login"
            className="flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[12.5px] font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Open the app
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      <main className="relative z-10">
        <section className="mx-auto max-w-3xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold text-muted">
            <LogoMark size={12} />
            About the project
          </span>
          <h1 className="mt-6 text-[34px] font-bold leading-[1.02] tracking-[-0.045em] sm:text-[52px]">
            A classroom project that
            <br />
            refused to
            <span className="ml-2 font-serif font-normal italic tracking-[-0.02em] text-muted">
              stay
            </span>
            <span className="text-accent-strong">.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[14px] leading-relaxed text-muted sm:text-[15px]">
            TickDone started as the capstone of a three-month PHP &amp; MySQL internship course at
            Mallabhum Institute of Technology. It is now a small, deliberate task manager — still
            by the same team, rewritten with the tools we actually wanted to learn.
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              className="flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[13.5px] font-semibold text-accent-ink transition-transform active:scale-[0.985] sm:w-auto"
            >
              <GitBranch className="h-4 w-4" />
              View the source
            </a>
            <Link
              href="/login"
              className="flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface px-6 text-[13.5px] font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-2 sm:w-auto"
            >
              Try the demo workspace
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">How it got here</h2>
          <div className="mt-4 grid gap-2.5 lg:grid-cols-3">
            {TIMELINE.map((entry) => (
              <article
                key={entry.tag}
                className="rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-border-strong sm:p-5"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent-strong">
                  {entry.tag}
                </span>
                <h3 className="mt-2 text-[13.5px] font-semibold tracking-[-0.02em]">{entry.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{entry.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                The team
              </h2>
              <p className="mt-2 font-serif text-[21px] italic tracking-[-0.02em] text-ink sm:text-[24px]">
                Seven people, one list
              </p>
            </div>
            <p className="text-[11.5px] leading-relaxed text-muted sm:text-right">
              BTech 3rd year · Dept. of Computer Science &amp; Engineering
              <br />
              Mallabhum Institute of Technology
            </p>
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((member) => (
              <article
                key={member.name}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 font-mono text-[11px] font-semibold text-ink">
                  {member.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-[13px] font-semibold tracking-[-0.015em]">
                    {member.name}
                  </h3>
                  <p className="mt-0.5 truncate text-[11px] text-muted">{member.role}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
            How it is built
          </h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {PRINCIPLES.map((principle) => (
              <article key={principle.title} className="rounded-2xl border border-border bg-surface p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-accent-strong">
                  <principle.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-[13.5px] font-semibold tracking-[-0.02em]">
                  {principle.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{principle.body}</p>
              </article>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {STACK.map((tool) => (
              <span
                key={tool}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[10.5px] text-muted"
              >
                <Check className="h-2.5 w-2.5 text-accent-strong" strokeWidth={3} />
                {tool}
              </span>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 text-[11px] text-muted">
          <Logo size={20} wordmarkClassName="text-[13px]" />
          <span className="font-mono text-[10px] text-muted/60">v2</span>
          <span className="ml-auto flex items-center gap-3">
            <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-ink">
              GitHub
            </a>
            <Link href="/" className="hover:text-ink">Home</Link>
            <Link href="/register" className="hover:text-ink">Create account</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
