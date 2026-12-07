# TickDone - PHP & MySQL Edition

> **Status: archived.** This branch preserves the completed PHP & MySQL build of TickDone (2025). It is kept as a public archive for reference and is no longer actively developed. The next version is being rebuilt from scratch with a modern Node.js stack.

TickDone is a feature-rich, full-stack to-do list web application. It was developed as part of a 3-month internship in PHP & MySQL by a team of B.Tech students. It showcases a complete user authentication system, task and list management, and a clean, responsive user interface.

## About the Project

This web application was created by a team of 3rd-year Computer Science & Engineering students from Mallabhum Institute of Technology. It represents the culmination of their learning and collaboration during a 3-month internship program focused on PHP and MySQL.

The archive received a final maintenance pass before being retired: bugs were fixed, the API and session handling were hardened, the codebase was reorganised, and the interface was made fully responsive. The original stack, layout and visual identity were kept intact.

## Project Status: Archived

| | |
|---|---|
| **Branch** | `archive/php-v1` |
| **State** | Feature-complete, frozen |
| **Default branch** | `main` (home of the future Node.js rebuild) |

This branch will not receive new features or dependency updates. It remains public so the original implementation, decisions and UI can be studied, run locally, or used as a reference.

The next iteration will rebuild the same product from scratch on Node.js with a modern framework, a redesigned UI, animation and a much larger feature set. It will live on `main`; this branch stays frozen.

## Features

  * **User Authentication:** Registration with email verification, sign in, and password reset. Passwords are stored with PHP's `password_hash()` and every session id is regenerated on sign in.
  * **Profiles:** A one-time profile step (name and date of birth) plus a read-only account page.
  * **Task Management:** Create, rename, describe, and delete tasks, tick them off, and set or clear a due date.
  * **Smart Views:** **Today** (everything due today or overdue) and **Upcoming** (everything due later), plus one view per custom list and an **Uncategorized** view for tasks without a list.
  * **List Organization:** Group tasks into custom lists. Deleting a list keeps its tasks and moves them to Uncategorized.
  * **Intuitive UI:** A clean, dark, responsive interface with inline validation, toasts, keyboard support, and reduced-motion support.
  * **Drag & Drop:** Reorder tasks with a simple drag-and-drop interface. The order is stored in the database and shared by every view.

## Technologies Used (Archive)

  * **Frontend:** HTML, CSS, JavaScript (no frameworks, no build step)
  * **Drag & Drop:** SortableJS 1.15 from a CDN (the feature degrades to no-op if the CDN is blocked)
  * **Backend:** PHP 8.0+ (PDO, no framework)
  * **Database:** MySQL 5.7+ / MariaDB 10.3+
  * **Mail:** PHPMailer (vendored in `TickDone/api/PHPMailer`)

## Project Structure

```text
TickDone/
  *.html              Pages (landing, about, auth flow, dashboard, profile)
  assets/
    css/              One stylesheet per page area
    js/               Plain scripts sharing a single `TD` namespace
      core.js         API helper, DOM factory, toasts, date helpers
      forms.js        Client-side validation mirroring the server
      landing.js      Header, scroll reveal and hero parallax
      auth.js         Sign in / sign up / password reset forms
      verify-email.js Resend-verification page
      profile.js      "One last step" profile completion form
      profile-view.js Read-only account page
      app.js          Dashboard controller (tasks, lists, panel, drag & drop)
    images/
  api/
    config.php        Database + mail configuration
    bootstrap.php     Session, JSON helpers, request parsing
    db.php            PDO connection
    validators.php    Shared validation rules
    mailer.php        Verification and reset e-mails
    api.php           Task and list endpoints
    login.php signup.php verify.php resend_verification.php logout.php
    forgot_password.php reset_password.php
    check_session.php get_profile.php complete_profile.php
  main.sql            Database schema
docs/                 Static GitHub Pages copy of the site
```

## Running the Archive Locally

The steps below keep the archived build reproducible; they are not a recommendation for new projects.

### Prerequisites

  * A web server environment (e.g., XAMPP, WAMP, or MAMP)
  * PHP 8.0 or newer with the `pdo_mysql` extension
  * MySQL or MariaDB

### Installation

1.  **Clone the repo**
    ```sh
    git clone --branch archive/php-v1 https://github.com/Birendra-Nath-Nandi/TickDone-todo-list-manager.git
    ```
2.  **Database Setup**
      * Create a new database named `tickdone_db` in phpMyAdmin.
      * Import `TickDone/main.sql` into the new database.
      * Already have tables from the old version? The import drops and recreates `users`, `lists` and `todos`, so export anything you want to keep first.
3.  **Configuration**
      * Open `TickDone/api/config.php`.
      * Set the database host, name, user and password if they differ from the XAMPP defaults (`root`, no password, `tickdone_db`). The same values can be supplied through the `TICKDONE_DB_HOST`, `TICKDONE_DB_PORT`, `TICKDONE_DB_NAME`, `TICKDONE_DB_USER` and `TICKDONE_DB_PASS` environment variables.
      * E-mail is disabled by default, so verification and reset links are never sent. In that mode the links are shown on screen (and returned by the API) so the whole flow works out of the box.
      * To send real mail, fill in the `mail` section (SMTP host, port, user, app password) and set `enabled` to `true`.
      * Set `app.debug` to `false` and `app.base_url` to your site's URL before deploying.
4.  **Run it**
      * With XAMPP/WAMP, copy the `TickDone` folder into `htdocs`/`www` and open `http://localhost/TickDone/`.
      * With PHP's built-in server, run `php -S localhost:8000 -t TickDone` from the repository root and open `http://localhost:8000/`.

## Security Notes

  * Every query uses prepared statements, and all rendered text goes through `textContent`/DOM APIs, so stored XSS is not possible.
  * Session cookies are `HttpOnly` and `SameSite=Lax`, strict session mode is on, and the id is regenerated on sign in and on e-mail verification.
  * All mutating API calls require a JSON request body, which keeps the endpoints out of reach for cross-site form posts.
  * Registration, password reset, and verification responses do not reveal whether an account exists.
  * `main.sql` is a plain text file. Keep it outside the web root (or block it in your server configuration) when the site is public.

## Screenshot

<p align="center">
  <img src="docs/assets/images/screenshot.png" alt="Screenshot"/>
</p>

## Team

  * **Birendra Nath Nandi** (Team Leader)
  * Soumyadeep Chatterjee
  * Soumyadeb Chakraborty
  * Pranay Dey
  * Subhadip Dey
  * Subhadeep Patra
  * Swadesh Nemo
