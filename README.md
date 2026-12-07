# TickDone

**A todo list that gets out of the way.** TickDone is a fast, keyboard-first task manager for
projects, labels and subtasks — with a quick-add bar that understands plain language, a command
palette, drag-to-reorder lists and a light/dark theme that actually matches.

![TickDone — Today view](docs/today-light.png)

## Highlights

- **Quick add in plain language** — type `Pay the electricity bill tomorrow 9am #home !high` and
  TickDone pulls out the due date, the label and the priority before you finish typing.
- **Views that answer questions** — Today (with an overdue shelf), Upcoming grouped by day,
  Inbox for anything unscheduled, All tasks, Completed, plus one page per project and label.
- **A real task panel** — notes, due date and time, four priority levels, project, labels,
  subtasks, duplicate, delete. Every edit autosaves after a short debounce.
- **Keyboard-first** — `⌘K` command palette, `g` + letter navigation, `n` for a new task,
  `y` to complete the focused task, `?` for the full cheatsheet.
- **Drag to reorder** — by pointer or from the keyboard (space, arrows, space). Order is stored
  per user, not per view.
- **Insights** — completion streak, 7-day chart, open work by priority and by project.
- **Light and dark themes**, a mobile layout with a bottom bar, and a proper empty state for
  every view.
- **Accounts on your own machine** — email + password sign-up, sessions in the database,
  password reset tokens, a rate limiter on auth routes, and a one-click demo workspace.

| Insights | Dark mode |
| --- | --- |
| ![Insights](docs/insights.png) | ![All tasks in dark mode](docs/all-dark.png) |

![About the project](docs/about.png)

## Stack

| Layer | Choice |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack, Route Handlers) |
| UI | React 19, Tailwind CSS 4, [motion](https://motion.dev) for transitions, lucide icons |
| Data | [Prisma 7](https://www.prisma.io) with SQLite via `better-sqlite3` |
| Client state | SWR with optimistic mutations |
| Validation | Zod |
| Auth | Database sessions, httpOnly cookies, `bcryptjs` password hashing |

No UI kit and no auth library — the components, the session layer and the API envelope are all
in `src/`, which keeps the whole app readable end to end.

## Getting started

```bash
git clone https://github.com/Birendra-Nath-Nandi/TickDone-todo-list-manager.git
cd TickDone-todo-list-manager
npm install            # also runs `prisma generate`
npm run db:reset       # create the SQLite database, run migrations, seed demo data
npm run dev            # http://localhost:3000
```

Sign in with the seeded demo account, or press **Explore the demo workspace** on the login page:

```
Email:    demo@tickdone.app
Password: demo1234
```

A fresh install needs no configuration: the database defaults to `./dev.db` and the app to
`http://localhost:3000`. Copy `.env.example` to `.env` if you want to change either.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Generate the Prisma client and build for production |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:seed` | Recreate the demo user, projects, labels and 25 tasks |
| `npm run db:reset` | Drop the database, replay migrations and seed |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Open Prisma Studio |

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `⌘K` / `Ctrl K` or `/` | Command palette — search tasks, projects, labels and actions |
| `g` then `t` `u` `i` `a` `c` `r` `s` | Today, Upcoming, Inbox, All, Completed, Insights, Settings |
| `n` | Focus quick add |
| `y` | Complete the focused task |
| `?` | Shortcut cheatsheet |
| `Esc` | Close the panel, dialog or palette |

## How it is put together

```
prisma/            schema, migrations
scripts/seed.ts    demo workspace
src/app/           routes: marketing page, auth pages, /app shell, /api handlers
src/components/    ui primitives, auth forms, app views
src/lib/           db client, session auth, validation, task service, date helpers
```

The client talks to a small JSON API (`/api/bootstrap`, `/api/tasks`, `/api/projects`,
`/api/labels`, `/api/me`) through one `fetch` wrapper. Mutations are optimistic: the UI updates
immediately, then SWR revalidates `bootstrap` so counts, overdue shelves and insights stay in
sync. Route handlers share a single envelope — `{ data }` on success, `{ error, fields? }` on
failure — and every state-changing request is checked for a same-origin `Origin` header.

Sessions are random 32-byte tokens kept in an httpOnly cookie; only a SHA-256 hash is stored in
the database, so a leaked SQLite file cannot be replayed as a login. Password resets use the same
pattern with a one-hour expiry. Email delivery is intentionally not wired up: in development the
reset link is surfaced in the API response so the flow is still testable end to end.

## About the project

The `/about` page tells the story: TickDone began in 2025 as the capstone
of a three-month PHP & MySQL internship course at **Mallabhum Institute of Technology** (BTech,
Dept. of Computer Science & Engineering), built by a team of seven students — Birendra Nath Nandi,
Soumyadeep Chatterjee, Soumyadeb Chakraborty, Pranay Dey, Subhadip Dey, Subhadeep Patra and Swadesh
Nemo — and was rebuilt from scratch as v2.

## The previous version

TickDone v1 was a PHP + MySQL app from 2025. It has been archived, untouched, on the
[`archive/php-v1`](https://github.com/Birendra-Nath-Nandi/TickDone-todo-list-manager/tree/archive/php-v1)
branch: same repository, its own README, its own history.

## License

Personal project — use it, fork it, learn from it.
