# SURHRMS — Journey Test Findings

API-only testing (no browser). Base `http://192.168.1.179:8008/api/`. Logged in as
`suraj`/`suraj@team1` (intern, employee_id 4, user_id 4) and `admin`/`admin12345`
(employee_id 1, user_id 1). Auth header = bare token. Date of run: 2026-12-22.

## Summary table

| # | Title | Severity | Endpoint |
|---|-------|----------|----------|
| 1 | Any user can self-promote to admin / full account takeover (`PUT /user/{id}`) | **CRITICAL** | `PUT /user/<pk>` |
| 2 | Any user can flip any user's admin/active flags (`PUT /user-flag-manage/{id}`) | **CRITICAL** | `PUT /user-flag-manage/<pk>` |
| 3 | Intern can create/edit/delete ANY employee's leave; apply leave AS another employee | **CRITICAL** | `POST/PUT /leave`, `PUT /update-leave-status/{id}`, `PUT /update-leave-date`, `DELETE /delete-leave-date`, `PUT /acknowledge-leave/{id}` |
| 4 | Intern can read/edit any task & feed in projects they are not a member of; create tasks; add self to any project | **MAJOR** | `GET/PUT /task/{id}`, `POST /task`, `GET /task-actions`, `GET /board`, `POST /project-employee` |
| 5 | Intern can punch ANY employee in/out and close their work sessions | **MAJOR** | `POST /start-working-on-project`, `POST /punch-out-all-employee` |
| 6 | Intern can write to any employee's profile rows (address/bank/edu/…) | **MAJOR** | `POST /address` (+ bankdetails, eduction, work, nominee, document) with `employee_id` |
| 7 | Intern can overwrite office IP allow-list | **MAJOR** | `POST /admin-setting` |
| 8 | Intern can read full interview pipeline via `PUT /update-interview/{id}`; overwrite feedback; stamp emails | **MAJOR** | `PUT /update-interview/{id}`, `PUT /feedback-from-employee/{id}`, `POST /send-interview-email/{id}`, `DELETE /delete-interview` |
| 9 | Intern can read deleted-employee records | **MINOR** | `GET /deleted-employee/` |
| 10 | 500 (HTML stack trace) on non-numeric / out-of-range input | **MINOR** | several |
| 11 | 500 on `DELETE /project-employee` with body id (client's own delete path) | **MAJOR** | `DELETE /project-employee` |

---

## 1. Privilege escalation & account takeover — `PUT /user/{id}` has NO authorization — CRITICAL

`accounts/employee_views.py::user_detail` (PUT) writes `email`, `type`, `is_admin`
and `password` on **any** user id with no check that the caller is that user or an
admin. Because `core/permissions.py::_role_flag` grants everything when
`user.is_admin` is true, setting your own `is_admin` unlocks the entire app.

Repro (logged in as **suraj**, the intern):
```
GET  /api/employee/1                       -> 403 (baseline: cannot read admin)
PUT  /api/user/4   {"is_admin": true}      -> 200
GET  /api/employee/1                       -> 200  (now reads admin's full profile)
GET  /api/interview?page=0&limit=5         -> 200, count 2   (recruiter data)
GET  /api/get-credential/?id=1             -> 200, count 14  (admin's credential vault)
```
Account takeover of any user:
```
PUT  /api/user/4   {"password": "hacked123"}   -> 200
POST /api/login    {"loginOremail":"suraj","password":"hacked123"} -> 200
```
Same works for `user/1` (admin) — an intern can reset the admin password or set
`is_admin:false` to lock the real admin out. `username` is the only field NOT in
the writable list, so renames don't take, but `is_admin`/`type`/`email`/`password` do.

Expected: only the account owner or a people-admin may edit a user; `is_admin`/`type`
must never be settable by a non-admin. Observed: anyone authenticated can.
(State restored after test: suraj is_admin=false, admin is_admin=true, passwords reset.)

## 2. `PUT /user-flag-manage/{id}` has NO authorization — CRITICAL

`user_flag_manage` toggles `is_admin, is_login, is_forgot, is_submit, is_active` on
any user id, no caller check.

Repro (as **suraj**):
```
PUT /api/user-flag-manage/1 {"is_admin": false}  -> 200
GET /api/user/1  -> admin's is_admin is now false   (admin de-privileged by an intern)
```
Also `{"is_active": false}` would disable any account. (Restored admin is_admin=true.)

## 3. Leave authorization holes — CRITICAL

`LeaveListView`/delete scope reads correctly to the owner, but the **mutating**
leave endpoints trust body ids and never check the caller owns the record.

As **suraj** (intern), against **Riya**'s leave (employee_id 2, leave id 1):

- Read Riya's per-day data: `GET /api/leave-dates/1` -> **200**, returns her dates.
- Approve/reject Riya's leave: `PUT /api/update-leave-status/1 {"leave_status":"reject"}` -> **200**, her `leave_status` changed to `reject`, `actioned_by` = Suraj.
- Edit Riya's leave: `PUT /api/leave {"id":1,"leave_date":"2026-01-01","reason":"PWNED","leave_dates":[...]}` -> **200**, reason/date overwritten.
- Apply leave **as Riya**: `POST /api/leave {"employee_id":2,"leave_date":"2026-11-05",...}` -> **200**, creates a request owned by Riya.
- Bypass the pending-only rule on someone else's request via the `is_admin` flag: `PUT /api/update-leave-date {"leave_id":1,"is_admin":true,"fullDayLeaves":[...]}` -> **200**. `update_leave_date` treats `is_admin` from the request body as approver rights (`is_approver = bool(request.data.get("is_admin")) or may_see_employees(...)`), so any user claims approver power by sending the flag.
- Acknowledge Riya's leave: `PUT /api/acknowledge-leave/1` -> **200**.
- Delete another employee's leave-date: `DELETE /api/delete-leave-date {"id":94}` -> **200**; since it was her last date, the whole leave was soft-deleted (`is_last_leave`).

`update_leave_status`, `acknowledge_leave`, `delete_leave_date`, and the PUT branch
of `leave_collection` have no ownership/permission guard at all. `update_leave_date`
has a guard but it is defeated by the client-supplied `is_admin` flag.

Expected: an intern may only read/withdraw their own pending leave (as the DELETE and
list paths already enforce); approving, editing, acknowledging, applying-as-another,
and editing others' dates must require people access. Observed: all allowed.

Note: Riya's seeded leave #1 was soft-deleted as a side effect of this test.

**Clean parts of the leave journey (verified working):**
- Apply (2026-12-28 fullday + 2026-12-29 firstHalf) → `total_days` 1.5, half-day counts 0.5. ✔
- Pending request does NOT debit the ledger; after `update-leave-status` `approved`, `excel-leave-employee/4?year=2026` Dec `leave_taken` went 1.0 → 2.5 and balance 9.5 → 8.0 (immediate, derived). ✔
- Withdrawing an **approved** leave as the owner is refused (404 "can no longer be withdrawn"); admin DELETE succeeds and ledger returns to 1.0. ✔
- A **rejected** leave does not debit (stayed 1.0). ✔
- Status string must be `approved`/`reject`/`request`; the client's `approve` and `approved_with_changes` values are rejected 400 "Unknown leave status" — see finding 10 note below.

## 4. Projects / PMS cross-tenant access — MAJOR

As **suraj** (not a member of project 1 "Apollo"):
```
GET /api/board?project_id=1                 -> 200, full board incl. tasks
GET /api/task/1                             -> 200, admin's task
PUT /api/task/1 {"title":"PWNED BY INTERN"} -> 200, title changed
GET /api/task-actions?task_id=1             -> 200, full activity feed
POST /api/task {"project_id":1,"board_id":1,"title":"...","task_priority_id":2} -> 200, task created in Apollo
POST /api/project-employee {"project_id":1,"project_employee":[{"employee_id":4,...}]} -> 200, adds self to Apollo
GET /api/project-members/1                  -> 200
GET /api/show-employee/2                    -> 200 (Riya's projects)
```
`project_names` / `project/?only_mine` scope correctly, but `board`, `task`,
`task_actions`, `create_task`, `project_employee` and `project-members` do not check
membership. (State restored: title reset, planted task & membership removed.)

**Clean parts of the PMS journey (verified working) on project 5 where suraj IS a member:**
- create task → board count 2→3; feed records `created`. ✔
- assign (`task-assignment`) → feed `assigned`. ✔
- comment w/ mention (multipart) → feed shows a `comment` entry (has `comment` key) AND a separate `commented` action entry (omits the key, per contract); `createdAt==updatedAt` aligned. ✔
- move board (`PUT /task` new_board_id/new_index) → counts track, feed `moved` with `Backlog -> Completed`. ✔
- archive (`DELETE /task is_archive`) → leaves board, appears in `/archive`. ✔
- restore (`PUT /task-resend` board_id+index) → back on board. ✔
- hard delete (`DELETE /task`) → gone (`GET /task` 404). ✔
- time logs via `start-working-on-project` → `project-wise-logs`, `project-task-wise-logs`, `project-time-logs` all reflect the minutes. ✔

## 5. Punch/session control of other employees — MAJOR

`start_working_on_project` and the punch endpoints take `employee_id` from the body.
As **suraj**:
```
POST /api/start-working-on-project {"employee_id":1,"punchInOut":true} -> 200
GET  /api/live-attendance (admin view)  -> Admin User now shows punched in
POST /api/punch-out-all-employee        -> 200, "Punched out 1 employees" (closed suraj's own session; the endpoint has no admin guard and will close the whole company at end of day)
```
An intern can punch any colleague in or out and corrupt their attendance/time logs.
(State restored: admin punched back out.)

**Clean parts of attendance journey (as suraj, own data):** punch in → `total_in_minutes`
rises, `punch_count` increments, `first_entry`/`last_event` set; toggle direction follows
last punch; appears in `all-employee-attendance-data`; a no-punch day returns
`total_in_minutes: null` (not 0) per contract. ✔

## 6. Profile rows writable for any employee — MAJOR

The collection POST honours a body `employee_id`, so an intern can plant rows on
anyone. As **suraj**:
```
POST /api/address {"employee_id":1,"Address_type":"present","address":"intern planted"} -> 200
GET  /api/address/1 (as admin) -> row present, owner employee_id 1
```
GET and PUT/DELETE-by-collection-list are correctly scoped (reading `address/1`,
editing admin's row id, and deleting admin's row id as suraj all return 403 "You may
only view/change your own details"). But **create** trusts `employee_id`. Same shape
applies to `bankdetails`, `eduction`, `work`, `nominee`, `document`. (Planted row removed.)

Note (positive): on **update**, the client-sent `employee_id` is correctly ignored —
suraj editing his own address with `employee_id:1` kept it on employee 4.

## 7. Office IP allow-list is world-writable — MAJOR

`POST /api/admin-setting` has no permission check. As **suraj**:
```
POST /api/admin-setting {"ip_addresses":["10.66.66.66"]} -> 200
GET  /api/get_ip_setting -> only 10.66.66.66 active (all office IPs replaced)
```
An intern can lock everyone out of IP-gated punching or whitelist an attacker IP.
(Restored to empty.)

## 8. Recruitment reachable by intern via the update path — MAJOR

List views (`/interview`, `/past-interview`) correctly return empty for suraj. But the
individual-record mutations have no `may_see_interviews` check:
```
PUT  /api/update-interview/39 {}                       -> 200, returns the full candidate record (read via no-op PUT)
PUT  /api/feedback-from-employee/39 {"status":"Rejected","hr_comments":"intern wrote this"} -> 200
POST /api/send-interview-email/39                       -> 200, stamps candidate_email_sent_at
POST /api/create-interview (multipart name=...)        -> 200, intern creates candidates
DELETE /api/delete-interview {"id":[39]}                -> 200, intern deletes candidates
```
So an intern can read (by probing ids), rewrite feedback/status, mark emails sent,
create and delete candidate records.

**Clean parts of recruitment journey (as admin):** create with `name`,
`interview_time:"03:13 PM"` (12-hr accepted), status label stored verbatim; feedback
saved; moving `interview_date` from 2026-12-30 to 2026-12-01 correctly flips the record
from `/interview` to `/past-interview`; delete returns `deleted_id`. ✔
(Test candidates cleaned up.)

## 9. Deleted-employee list exposed to intern — MINOR

`GET /api/deleted-employee/` returns 8 soft-deleted employee records (names, emails)
to suraj. Expected to require people access like `/employee/`.

## 10. 500 HTML stack traces on bad input — MINOR (info leak + DEBUG on)

Server runs with `DEBUG=True`; malformed input yields full Django stack-trace HTML
(not JSON), leaking file paths and framework versions:
- `POST /employee-attendance-data {"employee_id":"abc"}` → 500 `ValueError`.
- `POST /monthly-attendance-report {"month":99}` → 500 `ValueError`.
- `GET /board?project_id=abc` → 500 `Field 'id' expected a number but got 'abc'.` (`Exception Location: .../django/...`).
These return `text/html`, which the client cannot parse (it toasts `error.message`),
so the user sees a broken screen. `monthly-attendance-report` with `month:null`/`year:0`
quietly returns data instead of validating.

Minor contract mismatch: the leave approve buttons in `ShowLeaveDates.js` call
`update-leave-status` with `leave_status` = `"approved"`, `"reject"`, or
`"approved_with_changes"`. The server accepts `approved`/`reject`/`request` and rejects
`"approve"` and `"approved_with_changes"` with 400 "Unknown leave status". The real
client sends `"approved"` (passes) and `"approved_with_changes"` (would 400) — the
latter path is broken. Verified: `approved` works, `approved_with_changes` → 400.

## 11. `DELETE /project-employee` 500s on the client's own payload — MAJOR (broken feature)

The client (`APIs/projectEmployee.js` → `Project.js`) deletes a project member with
`method: "delete"`, `endpoint: "/project-employee"`, body `{id: [<id>]}`. The server's
`project_employee_collection` only special-cases POST; for DELETE it falls through to
`_project_employee_collection(request)` passing the DRF `Request`, which crashes:
```
DELETE /api/project-employee {"id":[39]} -> 500
AssertionError: The `request` argument must be an instance of `django.http.HttpRequest`,
not `rest_framework.request.Request`.  (projects/views.py:198)
```
Removing a member from a project is therefore completely broken from the UI.
(The URL-param form `DELETE /project-employee/39` works — but that is not what the
client sends.) Root cause: line 198 should call `_project_employee_collection(request._request)`
or route DELETE through the same code path.

---

## Verified clean
- **Credential journey**: suraj creates a credential (multipart, Bearer) → appears in his own `/get-credential/?id=4` → shares with admin (emp 1, no edit) → admin sees it in `/shared-credential-list` wrapped as a share record (`row.credential`, `shared:true`) → admin without edit right is refused edit (403) and delete (403) → admin pins via `PUT /pin-credential-sharing/` (pinned state persists) → suraj revokes via `POST /remove-credential-access/{share id}` → admin no longer sees it. `/get-credential/` is owner-scoped (admin asking for `?id=4` still only gets its own rows unless people-access). An intern pinning/updating/deleting/sharing an admin-owned credential is correctly refused (404/403). No authorization hole found here. ✔
- **Profile GET/update scoping** (finding 6 is create-only): reads and edits of other employees' address/bank/edu/work/nominee/document are refused 403; non-numeric id fails 400 (not an empty 200). ✔
