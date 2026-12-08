# EWU ResearchHub

EWU ResearchHub is a web application for research collaboration between East
West University students, faculty, and administrators. Students can discover
research opportunities, request faculty supervision, and share papers. Faculty
can review requests and manage research papers, while administrators manage
users, research domains, projects, and applications.

## Technology

- Frontend: Next.js, React, Tailwind CSS, and DaisyUI
- Backend: PHP 8+ with MySQLi
- Database: MySQL or MariaDB

## Requirements

- Node.js 20.9 or later and npm
- PHP 8 or later with the MySQLi extension
- MySQL 8+ or MariaDB 10.4+

## Run locally

### 1. Get the project

```sh
git clone https://github.com/rakibhasan001/ewu-research-hub.git
cd ewu-research-hub
```

### 2. Set up the database

Create the schema by running these SQL scripts in order using phpMyAdmin or a
MySQL/MariaDB client:

1. `database/01_create_database.sql`
2. `database/02_create_tables.sql`
3. `database/03_constraints.sql`
4. `database/04_indexes.sql`
5. `database/05_views.sql`
6. `database/06_triggers.sql`
7. `database/07_seed_data.sql`
8. `database/09_additional_sample_data.sql`
9. `database/11_create_research_papers.sql`
10. `database/12_admin_manage_research_domains.sql`

`08_test_queries.sql` and `10_advanced_queries.sql` are optional query examples,
not setup scripts. If upgrading an older database, back it up first and follow
the instructions in `database/13_research_request_faculty_migration.sql`.

### 3. Configure the backend

Create `backend/config/db.local.php` with your local database credentials. This
file is ignored by Git:

```php
<?php
return [
    'host' => '127.0.0.1',
    'port' => 3306,
    'database' => 'ewu_research_hub',
    'username' => 'root',
    'password' => '',
];
```

Use your database username and password. For anything beyond local development,
use a restricted database account rather than `root`.

From the project root, start the PHP API:

```sh
php -S localhost:8000 -t backend
```

On Windows with XAMPP, use the path to its PHP executable if `php` is not on
your PATH:

```powershell
& "C:\xampp\php\php.exe" -S localhost:8000 -t backend
```

### 4. Configure and run the frontend

Create `frontend/.env.local` containing:

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
```

Use the same hostname (`localhost`) for the frontend and API. Do not mix
`localhost` and `127.0.0.1`; browsers treat them as different sites, so the
authentication cookie will not be sent between them.

In a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Keep the PHP API and
database running while using the app. If you change the frontend port or
backend URL, update the API URL and set `FRONTEND_ORIGINS` for the backend to
the frontend's exact origin.

## Demo accounts

The seed data provides these local demo accounts. The password for each is
`password`.

| Role | Email |
| --- | --- |
| Administrator | `admin@ewuresearch.local` |
| Faculty | `faculty1@ewuresearch.local` |
| Student | `student1@ewuresearch.local` |
| Student | `student2@ewuresearch.local` |

These are public demonstration credentials. Never use them in production.

## Contributors and collaborators

- [rakibhasan001](https://github.com/rakibhasan001) - project maintainer
- [Kazi Nyeemul Islam Nibir (@KatziNibir)](https://github.com/KatziNibir)
- [@shanjeda-alam](https://github.com/shanjeda-alam)
- [@tasfialam](https://github.com/tasfialam)

## Checks

Run frontend checks from `frontend/`:

```sh
npm run lint
npm run build
```

Run backend validation tests from the project root:

```sh
php backend/tests/admin_management_validation.php
php backend/tests/research_papers_validation.php
```

Database-dependent checks should use a disposable local database, not production
or personal data.
