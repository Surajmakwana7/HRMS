# SURHRMS — handover

Everything a developer needs to run the system, call the API and keep the
client working. Share this folder as-is.

## What this is

SURHRMS is an HRMS: employees, leave, attendance, a Kanban project tool, a
credential vault, interviews, inventory, and **AskHR**, an assistant that
answers policy questions and performs tasks from chat.

- **Frontend** — React 18 (CRA), MUI 5, Redux Toolkit, `easy-redux-http-call`.
- **Backend** — Django 5.1 + DRF + SimpleJWT, Postgres 16 (docker compose).

## Read in this order

| File | Why |
|---|---|
| **`BACKEND_SETUP.md`** | Get the API running in about five minutes. |
| **`FRONTEND_GUIDE.md`** | How the client is wired, where to add a screen, how to add an endpoint. |
| **`API.md`** | All 243 routes, what each does, grouped by area. |
| **`postman/`** | Import and call them. Log in first — the token stores itself. |
| **`docs/BACKEND_CONTRACT.md`** | **The most important file here.** ~140 rules the client demands of the server, each one found by breaking a screen. Read before changing any response shape. |
| `docs/LIMITATIONS.md` | What is deliberately not done, and where this differs from the original. |
| `docs/ADMIN_BACKLOG.md` | The admin panel, not yet built. Next big piece of work. |
| `docs/DEMO.md` | Logins and a running order for showing it to someone. |
| `docs/ASKHR.md`, `docs/POLICY_LIBRARY.md` | The assistant, and how policy documents get into it. |
| `docs/KNOWLEDGE_TRANSFER.md` | The knowledge-transfer flow and who may do what at each step. |
| `docs/TIMESHEET.md` | Month-wise timesheets: the lifecycle, who may write, the CSV export. |
| `docs/SALARY_SLIPS.md` | Salary slips — **read this before adding any sensitive upload**; these files deliberately never touch `media/`. |
| `docs/RUN.md` | Running it on the office network. |
| `env/` | `.env` templates for both halves. The real `.env` files are not in git. |

## The five things that bite newcomers

1. **`Authorization: <token>`** — the bare token, no `Bearer`. Five upload
   routes are the exception and do send `Bearer`; `API.md` marks them.
2. **Response bodies are flat.** No `{data: ...}` wrapper, ever.
   `easy-redux-http-call` puts the raw body in `state.data`, so a wrapper puts
   every field one level out of the client's reach.
3. **A business failure is HTTP 200 with `status: false`.** The client treats
   *any* 401 as an expired session and logs the user out, so only genuine auth
   failures may 401.
4. **Lists are `{rows, count}` with a 0-based `page`.** Not DRF's
   `results`/`next`.
5. **Deletes return `deleted_id`.** The client splices the row out of the table
   by that id instead of refetching.

All five, and about 140 more specific ones, are in `docs/BACKEND_CONTRACT.md`.

## Keeping this folder honest

`API.md` and the Postman collection are generated from the live URL
configuration, so they cannot drift:

```bash
cd backend && ../.venv/bin/python tools/gen_api_docs.py
```

Add a route and re-run it. If the route's view has no docstring the script says
so — put the description in `backend/tools/api_descriptions.py`, next to the
example request bodies.

## Tests

Fifteen suites, all against a live server, all exiting non-zero on failure:

```bash
cd backend
./tests/smoke_reads.sh                 # every GET
python3 tests/smoke_writes.py          # create/update/delete flows
python3 tests/smoke_authz.py           # permission boundaries
python3 tests/smoke_authz_sweep.py     # every write endpoint, probed as an intern
python3 tests/smoke_knowledge.py       # knowledge transfer: the flow and its boundaries
python3 tests/smoke_timesheet.py       # timesheets: the month lifecycle and its locks
python3 tests/smoke_payroll.py         # salary slips: who may read the bytes
python3 tests/eval_askhr.py            # 20 golden questions for the assistant
```

Run `smoke_authz_sweep.py` after touching any write endpoint. It builds and
removes its own fixtures, so it is safe against a demo database.
