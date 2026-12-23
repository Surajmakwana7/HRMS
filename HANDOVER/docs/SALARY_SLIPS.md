# Salary slips

HR publishes a slip to an employee for a given month. The employee opens it
and marks it received.

## The one thing to understand first

**A payslip's bytes are not served from `media/`.**

Everything under `backend/media/` is served by the static handler with no
authentication at all — fine for a project avatar, not for somebody's net
pay. Salary slips are therefore written to `backend/private/`, which nothing
serves, and reach the employee only through:

```
GET /api/salary-slip-download/<id>
```

which checks who is asking before it opens the file. `tests/smoke_payroll.py`
proves both halves: that the file is outside `media/`, and that the static
handler refuses it.

If you add any other sensitive upload, do the same thing — see
`backend/payroll/models.py`, where it is two lines.

## Who may do what

| Who | May |
|---|---|
| HR (people access) | Publish a slip, replace one, withdraw one, see every slip and whether it was received |
| The employee | See **their own** slips, download them, mark them received |
| Anyone else | Nothing. Another employee's slip returns **404** — not 403, because whether a colleague has a March slip is not a third party's business |

### Rules worth stating

- **One slip per employee per month.** Publishing the same month again
  *replaces* the file. Two slips for March is a question ("which one is
  real?"), not a record.
- **A replaced slip must be acknowledged again.** It is a new thing to read,
  so the old confirmation does not carry over.
- **HR cannot acknowledge on an employee's behalf.** An acknowledgement
  somebody else can make records nothing.
- **Amounts are hidden until asked for.** Gross, deductions and net render as
  `••••••` with an eye button per row; revealing March does not reveal April,
  and reloading the list covers everything again. Pay is the one figure on
  these screens a colleague should not be able to read off a shoulder. This
  is a shoulder-surfing guard, not access control — the API returns the
  numbers to whoever is entitled to the row, which is the employee and HR.
- **Amounts are optional.** HR may publish the PDF alone; the gross/deductions/
  net columns exist so an employee can scan a year without opening twelve
  files.

## Where it lives

| | |
|---|---|
| Models | `backend/payroll/models.py` — `SalarySlip` |
| Endpoints | `backend/payroll/views.py`, wired in `surhrms_api/api_urls.py` |
| Tests | `backend/tests/smoke_payroll.py` — 43 checks |
| Screen | `frontend/src/pages/SalarySlips/` |
| API helper | `frontend/src/APIs/salarySlips.js` |
| AskHR tool | `list_my_salary_slips` (read-only, own slips only) |

## Known gaps

- **No payroll calculation.** This stores and distributes slips; it does not
  compute them. The numbers are whatever HR types in alongside the file.
- No bulk upload. One employee per publish, so a 60-person month is 60
  uploads. A zip-with-naming-convention importer is the obvious next step.
- `backend/private/` is on local disk. Anything beyond one machine needs
  object storage with signed, short-lived URLs.
