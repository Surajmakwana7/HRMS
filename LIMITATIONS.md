# Limitations

## Backend

| # | Item | Status |
|---|------|--------|
| 1 | **Server source** | Not recoverable from the client bundle, so `backend/` is a reconstruction in Django 5 + DRF, not a port. Paths, payload keys and response keys are taken from the recovered `APIs/*.js` and the components that read them. |
| 2 | **DB schema** | Inferred from the fields the frontend reads and writes. Column names match; **types, nullability, defaults, indexes and every relationship are my inference**, not the original schema. Migrating real data into it would need a mapping pass. |
| 3 | **Email delivery** | No SMTP configuration was recoverable. Password resets, invitations and interview invites record their state and log the token or link to the console instead of sending. `email_sent_at` still drives the UI's "sent / resend" distinction. |
| 4 | **BioTime device** | The original posts to `http://122.170.107.160/biotime/employeeattendance`, an on-premise punch device on a private address. Not reachable and not reimplemented; punches come from the web endpoint or from manual entry. `Employee.easy_time_id` is kept so device rows could be matched later. |
| 5 | **Web push** | Implemented with `pywebpush`, but needs its own VAPID keypair — the original's private key is not in the client. Set `VAPID_PRIVATE_KEY` / `VAPID_PUBLIC_KEY` and update the key in `frontend/.env`. Until then push is skipped and in-app notifications still work. |
| 6 | **Credential vault** | Secrets are stored as written, because the client displays and copies them back, so they cannot be hashed. Encrypting at rest is a deployment decision and is **not** done here. |
| 7 | **socket.io** | Not reimplemented. Every `socket.on(...)` in `App.js` is commented out, so the deployed app does not use it either — Kanban updates there are refetch-on-action, not pushed. |
| 8 | **Business rules** | Sandwich-leave handling, probation and notice-period policy, and leave accrual are modelled from what the UI exposes (`is_sandwich`, `is_sandwich_blacklisted`, the half-day split). The original's exact policy is not knowable from the client and may differ. |

## Frontend

| # | Item | Status |
|---|------|--------|
| 9 | `components/common-component/WorldColck` | The only module absent from the shipped source maps. Its single usage is commented out, so webpack tree-shook it — the deployed app does not contain it either. The dead import was removed. **No fidelity loss.** |
| 10 | Dead imports removed (7) | `yup/lib/locale`, `AI_getEmployeeWiseLogs`, `AI_finishParty` and four unused icon imports. All referenced non-existent exports and were tree-shaken out of the deployed bundle too. **No fidelity loss.** |
| 11 | Dependency versions | Not published anywhere, so inferred: React pinned to the 18.3.1 found in the bundle; the rest resolved to the newest version compatible with the recovered source (redux 4 / react-redux 8 are required by `easy-redux-http-call`). Builds clean. |
| 12 | `assets/celebration.jpg` | Referenced only from a commented-out import; not present in the deployed build. |
| 13 | `dummyFile.png` | Recovered by decoding the inlined base64 data URI from the bundle (CRA inlines assets under 10 KB), not from `/static/media`. Pixel-identical. |
| 14 | Branding | The recovered UI still carries the original IIH Global logo and wordmark on the login screen. Only the project, package, document title and database were renamed to SURHRMS. Say the word and the in-app branding goes too. |

## Not verified

- No data was ever read from the live `hrmsapi.iihglobal.net`, so response
  shapes come from reading the client, not from observed payloads. Endpoints
  whose exact shape the client does not pin down (notably the aggregate and
  report payloads) are my best reading. One captured real response per domain
  would settle them.
- Load, concurrency and permission behaviour under multiple real users is
  untested; the smoke suites exercise correctness, not scale.


## Leave accrual rate is inferred

The original server computes the monthly leave credit and never sends the
rule to the browser, so there was nothing to recover it from. The ledger
credits **1.5 days a month (18 a year)**, the usual Indian earned-leave
figure, and nothing before the month an employee joined.

It is a setting, not a constant — `LEAVE_ACCRUAL_PER_MONTH`, overridable by
environment variable — so correcting it is a config change and a recompute,
not a code change. `paid_days` is left at zero: it is a payroll figure, and
nothing in the recovered client writes or derives it.


## The comment dropzone logs MIME warnings

`CardDetails.jsx` renders `<Dropzone accept={"image/*"} />`, passing a string
where react-dropzone v14 wants an object. The library iterates the string's
character indices and logs "Skipped 0 because it is not a valid MIME type"
once per character.

This is the original application's own bug, reproduced faithfully from the
recovered source. Uploads still work, because the broken filter is ignored.
Fixing it would mean diverging from the original, so it is recorded here
instead.


## DEBUG is on, and that changes what errors look like

`backend/.env` ships with `DEBUG=1` for local work. With it on, an unhandled
exception answers with Django's HTML stack trace instead of the JSON
envelope, which the client cannot parse.

The routes that used to do this are fixed and covered by
`tests/smoke_authz.py`, but the setting is still the wrong one for anything
but a laptop: turn `DEBUG=0` before this is reachable by anyone you do not
trust, and set a real `SECRET_KEY`.

## AskHR and the policy library (22 Dec 2026)

- **Voice needs a secure page.** On plain HTTP served from anything but
  localhost, Chrome removes `navigator.mediaDevices` altogether: there is no
  permission to grant and no prompt to accept. Dictation therefore works at
  `http://localhost:3100` on the server itself, or over TLS via
  `./run-https.sh`, and the mic button explains this rather than vanishing.
  The LAN certificate is self-signed, so each person clicks through a warning
  once per browser — on the API origin as well as the app's, or requests fail
  with nothing in the console.
- **Identity documents are write-once for the employee.** Filing an Aadhaar
  or PAN through the chat or the Documents screen now locks that slot;
  replacing it needs people access. Free-form "other" attachments are
  unchanged. This is a deliberate departure from the original app, which let
  employees overwrite their own identity documents freely.
- **Section numbering is the document's own.** A policy with no numbered
  headings still ingests, but can only be cited by name, so answers from it
  are weaker. Scanned PDFs are rejected rather than silently ingested empty.
- **The holiday calendar was corrected** to the ten dates published in Leave
  Policy 2026. It previously held 34 seeded rows that disagreed with the real
  list — AskHR surfaced the discrepancy itself when asked about January.
- **The real handbook is silent on several common questions** — working
  hours, notice period and probation length all defer to the appointment
  letter or to project requirements. AskHR answers "the handbook says it is
  in your appointment letter" and logs a gap, which is correct, but means
  those questions still reach a person.

## Deliberate divergences from the original (22 Dec 2026)

- **Documents can be uploaded from `/document`.** The original disables every
  upload button on that screen (`window.location.pathname === "/document"`),
  and the detail screen that would allow it is HR-only — so an ordinary
  employee could never file their own documents at all. Uploading is enabled
  here; deleting stays disabled, which matches the write-once lock.
- **The dashboard drops "Pending Leave requests"**, and orders the employee
  view My Projects, This Month's Leaves, Today's Absentees.
- **Technology proficiency is 0-5**, matching the slider. Fixture data had
  used a 0-100 scale, which pinned every slider at maximum.
- **Knowledge Transfer is new**, not recovered — the original has no such
  screen. See `KNOWLEDGE_TRANSFER.md`.
- **Timesheet is new**, not recovered. See `TIMESHEET.md`.
- **Salary Slips is new**, not recovered, and stores and distributes slips —
  it does **not** calculate payroll. The amounts are whatever HR types in
  beside the file. See `SALARY_SLIPS.md`.

## Uploaded files are served without authentication (23 Dec 2026)

Everything uploaded — identity documents, credential attachments, project
logos, and now knowledge-transfer documents — is served straight from
`/media/` by Django with **no permission check**. Anyone who can reach the
server and knows or guesses a file name can read the bytes, regardless of who
the record belongs to.

This is how the app has always worked, and the database rows around those
files *are* properly scoped — a colleague cannot list your documents through
the API. It is the file URLs that are open.

It matters more now than it did: a knowledge transfer is explicitly a record
of material one person gave another, and an Aadhaar card was already the worst
case. Fixing it means serving every upload through a view that checks the same
permission as the row it hangs off, and switching `MEDIA_URL` to that view.
That is one change in `core/`, not per-feature work, and it is not done.

**Salary slips are the exception, and the pattern to copy.** They do not go
near `media/` at all: the bytes are written to `backend/private/`, which
nothing serves, and come back only through `GET /api/salary-slip-download/<id>`
after a permission check. `tests/smoke_payroll.py` asserts both halves,
including that the static handler refuses the path. Two lines in
`payroll/models.py` do it. When the general fix lands, salary slips need no
change; everything else does.

### Timesheet hours are not reconciled against attendance

A timesheet claiming nine hours on a day with no punch is accepted. The two
records are independent, and comparing them is a report somebody should write,
not a block somebody should hit — an employee who forgot to punch should not
be unable to describe their day. Nothing does that comparison yet.

