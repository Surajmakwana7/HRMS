# Backend setup

Python 3.11+, Docker, Node 18+.

## 1. Database

```bash
docker compose up -d          # Postgres 16 on localhost:5434
```

Port **5434**, not 5432 — chosen so it does not collide with a Postgres you
already run.

## 2. Environment

```bash
cp HANDOVER/env/backend.env.example backend/.env
```

Fill in `SECRET_KEY` and `DB_PASSWORD`. For local work:

```
DEBUG=1
CORS_ALLOW_ALL=1
ALLOWED_HOSTS=localhost,127.0.0.1
```

`DEBUG=1` returns a full stack trace on any error. Fine on a laptop, wrong
anywhere else.

AskHR needs one more line, an OpenAI key:

```
OPENAIKEY="sk-..."
```

Without it every other part of the app works and only the assistant is dead.

## 3. Install and migrate

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
cd backend
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py seed          # creates admin / admin12345
../.venv/bin/python manage.py seed_demo     # colleagues, projects, 8 weeks of punches
```

`seed_demo` is idempotent and additive. It never touches the `admin` or
`suraj` accounts and never overwrites a real punch, so it is safe to re-run.

## 4. Run

```bash
cd backend
../.venv/bin/python manage.py runserver 8008
```

API at `http://localhost:8008/api`. Check it:

```bash
curl -s localhost:8008/api/login -H 'Content-Type: application/json' \
  -d '{"loginOremail":"admin","password":"admin12345"}'
```

A `token` in the reply means you are done.

## 5. Frontend

```bash
cp HANDOVER/env/frontend.env.example frontend/.env   # REACT_APP_API=http://localhost:8008/api
cd frontend && npm install && npm start              # http://localhost:3000
```

## Logins

| User | Password | Sees |
|---|---|---|
| `admin` | `admin12345` | Everything — employees, departments, interviews, the vault |
| `suraj` | `suraj@team1` | The employee view — their own projects, leave, attendance, profile |

Always click through both. Most authorization bugs only show up in the second.

## Project layout

| App | Covers |
|---|---|
| `accounts` | users, employees, departments, roles, dashboard counts |
| `employee_profile` | address, bank, education, work history, nominee, documents, technologies |
| `leave` | requests, per-day breakdown, balances, holidays, calendar, Excel import |
| `attendance` | punches, sessions, summaries, analysis, missed-punch alerts |
| `projects` | projects, members, Kanban boards, tasks, comments, labels, time logs |
| `recruitment` | the interview pipeline |
| `workspace` | credentials, announcements, incidents, handover, notifications, feedback, party, audit log |
| `inventory` | assets, models, brands, items, suppliers |
| `assistant` | AskHR — agent loop, tools, the policy library and its ingestion |
| `core` | the response envelope, bare-token auth, list base, CRUD factory, permissions, uploads |

`core/` is where the contract lives. `core/envelope.py` makes bodies flat,
`core/authentication.py` reads the bare token, `core/permissions.py` holds
`may_see_employees` / `may_see_project` / `may_see_task`, and `core/crud.py` is
the factory the ~40 plain CRUD entities share.

## Management commands

| Command | Does |
|---|---|
| `manage.py seed` | The baseline: admin account, roles, departments, priorities 1-4 |
| `manage.py seed_demo` | Colleagues with tech stacks, an announcement, 8 weeks of punches. Idempotent. `--status` prints the dataset |
| `manage.py seed_employee` / `seed_punches` / `seed_credentials` / `seed_interviews` | Narrower fixtures for one area |
| `manage.py ingest_policy "Leave Policy" file.pdf --doc-version 2026 --replace` | Puts a policy document into AskHR's corpus. `--list` shows what is loaded |

`--doc-version`, not `--version` — Django owns that flag.

## Things that will catch you out

- **`manage.py check` does not execute function bodies.** A permission guard
  that references a name imported inside another function passes `check` and
  raises `NameError` at request time. Import guards at module level, then
  actually exercise the path.
- **`python -I` cannot import the project.** A test helper that calls
  `django.setup()` inside a try/except will silently return empty under
  isolated mode.
- **Business failures must be HTTP 200.** See the contract doc.
