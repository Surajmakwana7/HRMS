# Running the demo

```bash
cd backend && ../.venv/bin/python manage.py seed_demo --status
```

Tops the dataset up and prints what is there. Idempotent and additive: it
never touches `admin` (id 1) or `suraj` (id 4), which the tests depend on,
and skips anybody it has already created, so running it twice changes
nothing. Attendance is filled only on days an employee has no punch, so a
real punch is never overwritten.

## Signing in

| Who | Username | Password | Sees |
|-----|----------|----------|------|
| Employee | `suraj` | `suraj@team1` | The employee view: own leave, documents, projects, AskHR |
| Seeded staff | `priya.sharma` … | `Demo@2026` | Same, with their own stack and attendance |

The admin account is `admin`; its password is yours, not stored here.

## What is worth showing

- **Dashboard** — My Projects, This Month's Leaves, Today's Absentees.
- **Attendance** — eight weeks of punches, in-office against out-of-office.
- **AskHR** (orange button, bottom right) — ask for a leave balance, apply
  for leave, attach a document and say what it is. The plan ticks as it
  works and the answer carries a button to the screen that proves it.
- **Technologies** — chips and proficiency sliders, 0-5.
- **Documents** — upload fills a slot; filing it locks it to HR.
- **Leave** — a request made from the chat appears here immediately.
- **Timesheet** — create a month, add a day's work, export the CSV, submit
  it, share it with HR and watch the rows lock — nobody has to approve it,
  and "Take it back" reopens it. The strongest beat: say to AskHR *"add 2 hours
  on the payment gateway today"* and then open the Timesheet screen — the
  line is already there, with the day's running total.
- **Salary Slips** — amounts are masked until you tap the eye, per row. As
  admin, share a PDF with an employee; sign in as that employee and mark it
  received, then show admin the confirmation. Worth
  saying out loud that the file is not on a public URL: it is served only
  after a permission check, unlike everything else in `media/`.
- **Knowledge Transfer** — share a service with a colleague, accept it in
  their login, sign it off.

## Voice

Dictation needs a secure page. On the server itself use
`http://localhost:3100`; for anyone else run `./run-https.sh` and open both
`https://<ip>:3443` and `https://<ip>:8443/api`, accepting the certificate
on each. On plain HTTP from a LAN address Chrome removes the microphone API
altogether, and the button says so.

## Before showing it

Run the suites — they clean up after themselves, but they do write:

```bash
cd backend
BASE=http://<ip>:8008 ./tests/smoke_reads.sh
for t in tests/smoke_*.py; do ../.venv/bin/python -I "$t"; done
../.venv/bin/python manage.py seed_demo --status
```

`tests/eval_askhr.py` calls the live model and costs money; it is not part
of that loop.
