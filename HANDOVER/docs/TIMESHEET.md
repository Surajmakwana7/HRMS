# Timesheet

Each employee writes down what they worked on, day by day, in a sheet that
covers one month. They can export it as CSV, submit it for approval, or just
tell AskHR *"add 2 hours on the payment gateway today"*.

## Why it is not the kanban board, and not the punch clock

The board knows which tasks exist. The punch clock knows how long somebody
was at work. Neither answers the question a timesheet answers: **on which
work did those hours actually go?** A card can sit "in progress" for three
weeks while the real effort went to a production incident nobody opened a
card for.

So an entry's task is **free text**, not a required link to a card. Plenty of
real work — a call, an incident, a review — never becomes a card, and a
timesheet that could only describe carded work would quietly under-report.
When there is a card, the entry links to it.

## The month is the unit

A sheet is one employee, one month, and there can only ever be one of each —
two sheets for March would make "March's hours" ambiguous, which is the whole
thing a timesheet is supposed to settle.

```
employee opens the month (or just logs a day)  ──▶  draft
employee submits it                            ──▶  submitted   ← rows freeze
HR approves                                    ──▶  approved
HR sends it back with a reason                 ──▶  rejected     ← open again
HR reopens an approved month                   ──▶  draft
```

| Who | May |
|---|---|
| The employee | Open a month, add/edit/remove entries while it is **draft or rejected**, submit it, export it |
| HR (people access) | Read every sheet (`?scope=all`), approve, reject with a reason, reopen |
| Anyone else | Nothing. Somebody else's sheet returns **404** — whether a colleague logged hours in March is not a third party's business |

### Rules worth stating

- **HR never writes somebody's hours.** Reviewing and writing are different
  powers; a reviewer who could edit the thing they approve is not reviewing.
  HR gets a `403` on the write routes even though it can read the sheet.
- **An employee cannot approve their own sheet.** Nor reopen it — that is the
  point of submitting.
- **Rows freeze on submission.** A sheet that can keep changing after it is
  signed is a draft with a signature on it.
- **A day cannot exceed 24 hours.** Not a policy, a typo guard: 8 typed as 80.
- **Logging a day opens its month.** There is no "create March first" step,
  because that step would exist only because the data model has one.

## Where it lives

| | |
|---|---|
| Models | `backend/timesheet/models.py` — `Timesheet`, `TimesheetEntry` |
| Endpoints | `backend/timesheet/views.py`, wired in `surhrms_api/api_urls.py` |
| Tests | `backend/tests/smoke_timesheet.py` — 71 checks, most of them refusals |
| Screen | `frontend/src/pages/Timesheet/` |
| API helper | `frontend/src/APIs/timesheet.js` |
| AskHR tools | `log_timesheet_entry`, `get_my_timesheet` in `backend/assistant/tools.py` |

## The CSV export

`GET /api/timesheet-export/<id>` is the one endpoint that does **not** return
the flat JSON body — it returns `text/csv` with a filename, because the
browser is meant to save it. Columns: Date, Day, Task, Project, Work type,
Hours, Description, and a total row at the bottom.

A plain `<a href>` cannot carry the auth header, so the screen fetches it with
the token and hands the browser a blob. The same is true of the salary-slip
download; see `SALARY_SLIPS.md`.

## AskHR

`log_timesheet_entry` goes through the **same endpoint the screen uses**, so a
line logged by talking obeys exactly the rules a line typed into the table
does — a submitted month refuses both. That is deliberate: one code path means
the assistant cannot quietly become a way around a rule the UI enforces.

Unlike punching, it does **not** ask for confirmation first. A timesheet line
is trivially editable afterwards; a punch is not.

## Known gaps

- No HR review screen. The approve/reject/reopen API is built and gated, but
  an HR user has to call it directly for now. See `ADMIN_BACKLOG.md`.
- No reminder when a month ends unsubmitted.
- Hours are not reconciled against attendance. A sheet claiming 9 hours on a
  day with no punch is accepted; comparing the two is a report, not a block.
