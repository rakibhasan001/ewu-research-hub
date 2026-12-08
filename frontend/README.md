This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

The application uses Inter through [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) and DaisyUI's light theme by default. Global styles keep the page background white and text dark, with navy primary accents.

## PHP authentication and faculty API

Set the public API base URL in `frontend/.env.local` to the Apache URL for this
project's PHP API (the URL should end with `/backend/api`), for example:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost/ewu-research-hub/backend/api
```

For local development, start the PHP API from the project root:

```powershell
& 'C:\xampp\php\php.exe' -S localhost:8080 -t backend
```

Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api` in
`frontend/.env.local`, then start Next.js from `frontend` with `npm run dev`.
For Apache, adjust the API URL to match the configured document root. The
browser sends session cookies to PHP; it never receives database credentials.
Configure the matching frontend origin in the PHP backend's
`FRONTEND_ORIGINS` setting.

The public faculty directory is served by
`GET /faculty/directory.php` and `GET /faculty/directory.php?slug=...`. It reads
the existing 66-profile JSON file without modifying it. The separate
`backend/data/faculty_images.json` mapping contains actual photo URLs obtained
from the official EWU profile pages; missing or failed photos use a neutral
placeholder. The current SQL schema has no faculty image or biography columns,
so the directory does not write or duplicate those records in MariaDB.

Public registration creates student accounts only. Faculty and Admin accounts
require an approved provisioning process. Login verifies the PHP session before
redirecting to a role-specific dashboard, and dashboard routes check the
current session and role. Faculty can manage their own research papers from
`/faculty/dashboard`; authenticated Students can browse papers from
`/student/dashboard`. Paper records and ordered author names are stored in the
normalized MySQL tables created by `database/11_create_research_papers.sql`.
Run that additive schema script after the existing database setup scripts and
before using the paper endpoints. Paper CRUD uses PHP MySQLi and requires the
PHP `mysqli` extension. Faculty ownership is enforced by the API, not only by
the frontend. The The other Admin resource pages still display static preview data. The public
faculty directory continues to use its existing JSON source; these management
pages edit the separate relational faculty account/profile records. Set the PHP
database password locally through `DB_PASSWORD` or the ignored
`backend/config/db.local.php` file before testing database-backed endpoints.
Do not put the database password in `frontend/.env.local` or any `NEXT_PUBLIC_*`
variable.

Admins assign each faculty member exactly one active existing research domain
when creating or editing the account. Students can request active faculty from
that list; faculty see incoming requests on their dashboard and can accept or
decline them. The student’s faculty/domain connection is confirmed only after
acceptance. Accepted student/faculty connections appear in the same research
team table on both dashboards, backed by the existing accepted request records.
Requests use
`GET/POST/PATCH/DELETE /research_requests.php`; DELETE withdraws a pending
request without deleting its record. Request schema, integrity constraints,
indexes, triggers, and procedures are defined in the existing database setup
scripts. Run `database/13_research_request_faculty_migration.sql` when upgrading
an existing database; it retains the lowest-ID domain for faculty with multiple
old mappings, which admins can then change. Mutating API requests require an
allowed frontend `Origin`.

## Faculty and research-domain administration

The Admin pages at `/admin/faculty` and `/admin/domains` read and write the
existing `faculty`, `users`, `research_domains`, and relationship tables through
PHP MySQLi endpoints. Every management endpoint rechecks that the session
belongs to an active ADMIN account. Creating faculty creates a FACULTY login
and profile in one transaction; the admin must select one existing active
research domain and securely share the initial password. Deleting a faculty
member or research domain deactivates it instead of removing referenced
records.

Run `database/12_admin_manage_research_domains.sql` after
`database/06_triggers.sql` and before using admin domain creation. It preserves
faculty domain creation while allowing active administrators to create domains
as requested. Faculty and domain names/emails remain protected by the existing
database uniqueness constraints. The remaining Admin resource pages and the
guest demo continue to use preview data.

Run the input validation checks from the project root with:

```powershell
& 'C:\xampp\php\php.exe' backend\tests\admin_management_validation.php
```

Run the paper-input validation checks from the project root with:

```powershell
& 'C:\xampp\php\php.exe' backend\tests\research_papers_validation.php
```

## Guest demo mode

Open `/demo` to choose a Student, Faculty, or Admin preview without logging in.
These dedicated guest routes use sample data only; interactive changes remain
in the browser session and are never sent to the PHP API or database. The real
`/student/dashboard`, `/faculty/dashboard`, and `/admin` routes remain protected
by session and role checks.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
