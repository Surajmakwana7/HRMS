# Admin panel — deferred work

Screens an employee-only account cannot reach, found while walking Abhay's
sidebar. Each needs the same treatment: click every control, match the data,
then scope it server-side.

## Attendance (deferred from the Attendance pass)

| Screen | Endpoint | What it needs |
|---|---|---|
| Punch Analysis | `POST /punch-analysis` | A far richer per-employee payload than the chart: `sessions[]` (entry, exit, duration, lunch, is_open, miss_punch), `gaps[]` (in_at, out_at, gap_minutes, lunch_minutes, out_of_office_minutes, is_lunch_break, miss_punch), `timeline[]` (time, device_type, terminal_alias, dummy_type, is_dummy, is_double_scan, in_lunch), plus `is_in_office`, `miss_punches`, `session_count`, `no_lunch_half_day`, `total_gap_minutes`. Most of this is already produced by `day_summary`; the timeline and terminal/double-scan markers are not. |
| Live Attendance | `GET /live-attendance` | Built, never driven through the UI. |
| General Attendance | `POST /all-employee-attendance-data` | Built, never driven through the UI. |
| Monthly report | `POST /monthly-attendance-report` | Built, never driven through the UI. |
| Punch out all | `POST /punch-out-all-employee` | Built, never driven through the UI. |

## Authorization to re-check

Four holes were found and closed by driving a low-privilege account:
company-wide absentees, the interview pipeline, other people's leave, and
other people's employee records. Every admin screen added later must be
scoped the same way — the client does **not** gate these, it simply renders
whatever the API returns.


## Leave balance payroll sheet (`/leave-balance`)

Not the employee Balance screen (`/balanceleave`, done). This is a monthly
payroll sheet, and it is the largest admin surface found so far.

- `GET /leave-balance?year=&month=` — one row per employee for a month,
  carrying the leave ledger **and** salary fields: `basic`, `hra`,
  `conveyance`, `medical`, `other`, `gross`, `ctc`, `net`, `pf`, `esic`,
  `pt`, `tds`, `lwf`, `total`, `deposit`, plus `bank`, `ifsc`, `pan`,
  `designation`, `gender`, `emp` and `statutory`.
- `PUT /leave-balance` — saves a **batch**: `{data: [row, ...]}`, used for
  inline edits, for the per-row `comment`, and for `all_report_submit`.
- `PUT /leave-balance-recompute` — `{month, year}`; rebuild the month.
  The employee ledger already recomputes on read via `leave/balance.py`,
  so this should reuse it rather than growing a second rule.
- `GET /leave-balance-sheet` — the printable sheet, exported as a PDF by
  the client.
- `/excel-leave-balance`, `/upload-excel-leave` and the discrepancies screen
  are a separate Excel import/compare flow.

Salary data is more sensitive than anything handled so far: scope every one
of these to people access, the same way the credential vault and the profile
tabs now are.

## Policy library screen (API is done, UI is not)

The ingestion engine is built and the endpoints are live and gated; what is
missing is the screen. It needs:

- a list of documents with version, status, page and section counts
- upload, with title / version / effective-from, and "replace" on an existing
  row so the old version is retired rather than overwritten
- a section viewer, showing exactly what the model is given — this is the
  first thing to open when an answer is wrong
- activate / retire toggles, and delete
- the `PolicyGap` queue: questions the handbook could not answer, which is
  the backlog of what to write next
- the `AssistantHandoff` queue: who is waiting on a person, and how long

See POLICY_LIBRARY.md for the endpoints.



## Knowledge transfer oversight (API is done, UI is not)

`GET /knowledge-transfer/?scope=all` returns every transfer in the
organisation and is already gated on people access. Nothing calls it.

An HR screen would want: the full list with both names, filters by status and
by person, the transfers that have sat in `requested` longest (a request
nobody accepts is the failure mode worth seeing), and a per-employee view —
"what has this person handed over, and what has been handed to them" — which
is the question a leaver's last week actually raises.

The per-employee view is also the natural place to link it to the existing
notice-period handover screen, which answers a narrower version of the same
question.


## Timesheet review (API is done, UI is not)

Every employee can keep a timesheet and submit it. Nobody can see the queue of
submitted months from a screen.

The endpoints exist and are gated on people access:

| | |
|---|---|
| `GET /api/timesheet/?scope=all` | Every sheet in the organisation, filterable by `year`, `status`, `employee_id` |
| `GET /api/timesheet-summary` | `awaiting_review` — the queue depth |
| `PUT /api/timesheet-review/<id>` | `{"action": "approve"\|"reject", "note": "..."}` |
| `PUT /api/timesheet-reopen/<id>` | Put an approved month back into draft |
| `GET /api/timesheet-export/<id>` | Any sheet as CSV |

What the screen needs: the queue of `submitted` sheets oldest first, the sheet
day-wise with its totals, approve and reject-with-a-reason, and a month view
across the team. Note that HR deliberately **cannot** edit an employee's
hours — reviewing and writing are different powers — so the screen is
read-plus-decide, not an editor.

## Salary slip bulk publishing (single publish is done)

HR can publish one slip at a time, which makes a 60-person month 60 uploads.
The useful admin feature is a zip of PDFs named by employee code plus a month,
mapped and published in one pass, with a preview of what it matched before
anything is sent. `POST /api/salary-slip` is the per-slip call it would loop.
