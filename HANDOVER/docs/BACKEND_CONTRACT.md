# eHR backend — Django reconstruction

Rebuilt from the recovered client. Every path, payload key and response key is
taken from `frontend/src/APIs/*.js` and the components that consume them; the
original server source and DB schema were not available.

## The contract (why this isn't stock DRF)

`easy-redux-http-call` stores the raw JSON body as `state.data`, and the client
reads straight off it. Three defaults had to be replaced:

| Piece | File | Why |
|---|---|---|
| Flat bodies, no envelope | `core/envelope.py` | `listPath: "data.rows"` resolves to `body.rows`. A `{"data": ...}` wrapper would put every field one level out of reach. |
| `{rows, count}` paging, 0-based `page` | `core/envelope.py` | `paginationMiddleware` treats `page === 0` as a fresh load; DRF emits `results`/`next`. |
| Bare `Authorization: <token>` | `core/authentication.py` | `APIs/index.js` sends no `Bearer` prefix. It also sends the literal string `null` when logged out, which must read as "no token" or every login 401s before the view runs. |

Errors are `{"error": {"message": "..."}}` with a non-2xx status — the client
toasts `response.error.message` verbatim.

### Aliased response keys

Several components read a key without guarding it (`data.announcement.length`,
`data.employee_list.map`, `card.project_task_assignments`). Those keys are
always present, sometimes alongside the generic `rows`, because a missing one
is an uncaught `TypeError` rather than an empty list:

| Endpoint | Extra key |
|---|---|
| `/get-all-announcement/` | `announcement` |
| `/project-access-employee` | `employee_list` |
| `/employee-with-name` | `employee` (with `first_name`/`last_name`) |
| `/user-logs/` | `all_activities`, `all_types`, `all_actionLog.{rows,count}` |
| `/board` | `board`, `board_list` |
| `/show-employee/{id}` | `employee`, `project_employee` |
| `/project-wise-logs` | `EmployeeTotalTimeLogs` |
| `/employee-attendance-data` | `employee_data` |
| `/employee-punch-detail` | `days` |
| `/get-holidays` | `data.holidays` *and* `data` |
| `/absentees` | `AbsenteeNames.{fullDayAbsenteeNames,halfDayAbsenteeNames,tomorrow}` |
| Task payloads | `project_task_assignments` |

## Run

```bash
docker compose up -d                       # Postgres on :5434
cd backend
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py seed         # admin / admin12345
../.venv/bin/python manage.py runserver 8008
```

Point the frontend at it: `REACT_APP_API=http://localhost:8008/api`.

## Tests

```bash
./tests/smoke_reads.sh                     # 78 GET endpoints
python3 tests/smoke_writes.py              # 59 create/update/delete flows
```

Both run against a live server and exit non-zero on any failure.

## Apps

| App | Covers |
|---|---|
| `accounts` | users, employees, companies, departments, roles, dashboard counts |
| `employee_profile` | address, bank, education, work history, nominee, documents, technologies |
| `leave` | requests and per-day breakdown, balances, holidays, leave calendar, Excel importer |
| `attendance` | punches, working sessions, summaries, punch analysis, missed-punch alerts, IP settings |
| `projects` | projects, members, Kanban boards, tasks, comments, labels, time logs |
| `recruitment` | interview pipeline |
| `workspace` | credential vault, announcements, incidents, handover, notifications, feedback, party menu, audit log, releases |
| `inventory` | assets, models, brands, items, suppliers |
| `knowledge` | knowledge transfer: request, accept, sign off, with documents |
| `timesheet` | month-wise sheets of day-wise work, submission and review, CSV export |
| `payroll` | salary slips: HR publishes, the employee acknowledges; files kept out of `media/` |
| `core` | response envelope, bare-token auth, search/sort list base, CRUD factory, direct uploads |

## Design notes

- **Derived, not stored.** Daily attendance figures are computed from punch
  rows at read time, so correcting a punch fixes every report. Leave usage is
  recomputed from approved requests rather than incremented, so repeated
  approve/reject cycles cannot drift.
- **Soft delete throughout.** Records are referenced by history elsewhere; a
  hard delete would orphan it. `core/crud.py` applies `is_deleted`, else
  `is_active`, else a real delete.
- **One CRUD factory.** Around forty entities differ only in model and
  serializer. Writing each by hand would be forty chances to get the envelope
  wrong. Anything with real behaviour — leave, punches, tasks, credentials —
  is written out longhand.

## Reference-match notes

Built by walking the reference employee account screen by screen. Findings
that were not obvious from the API modules alone:

| Screen | What the client demands |
|---|---|
| Dashboard | Both employee cards are gated on `user.only_employee_view`. "This Month's Leaves" is approved leave **in the current month**, not pending requests. |
| Dashboard | The absentee and interview widgets have no permission check of their own — they render whenever rows come back. Both are scoped server-side in `core/permissions.py`, or an intern sees the whole company's absences and the recruitment pipeline. |
| My Projects | `/show-employee/{id}` takes the **employee** id, and the array must sit at `body.employee.rows`. |
| My Projects | Rows carry `employee_notes`, not `notes`. It must be **null when empty** — the dialog opens read-only whenever the value is not strictly null, so `""` silently locks the editor. |
| My Projects | A completed project's checkbox is disabled client-side; the same rule is enforced in `start_working_on_project` so the API cannot be talked into it. |
| Project detail | Boards use `title`/`index`, not `name`/`position`, and must carry `project_tasks` (always an array) plus a nested `project` — the page heading destructures `board[0].project`. |
| Project detail | `/project-names` rows are keyed on `project_id`. For an employee-only viewer the list is scoped to their own projects, since the dropdown switches the board. |
| Kanban quick-add | Posts `description: null` and `task_priority_id`, so the payload is normalised before validation. Priorities **must** exist with ids 1-4 ("Low", "Medium", "High", "Critical") — `selectPriority` hard-codes that map and the quick-add hard-codes id 2. |
| Card dialog | `/task/{id}` is a **task** lookup returning `tasks[0]`, not a project list — despite `listPath: "data.task_list"`, which nothing reads. |
| Card dialog | `/find-employee-name-from-project` returns `project[0].projectemployees`; the index is unguarded. The priority chip reads `task_priority_id`, the raw id. |
| Card dialog | `/label` answers GET as well as POST/DELETE, returning `data.labels`. |
| Add Employee | `/employee/` honours `project_id` + `project_emp_type=exclude|include`. Each row nests `user.is_active` as the **string** `"0"` (selectable) or `"1"` — the picker tests `=== "0"`. The leading "admin admin" option is hard-coded in the client, not data. |
| Archive drawer | `/archive` returns `{board, total}` where every row is a full task payload plus a nested `project_board`, because the drawer renders them through the Kanban card. |
| Archive drawer | `/task-resend/{id}` is **unarchive-to-board** (`board_id` + `index`), not a notification resend — the name is misleading. |
| Leave list | Rows carry `leaveCount`, `type` ("leave" / "extra") and `action_by`. `leaveCount` must be **sent**: the table only computes it client-side when the key is exactly `null`, and an absent key renders blank. |
| Leave list | `leave_status` stays lowercase — `Leave.js` capitalises it before display. Two screens compare different casings; the lowercase one drives the admin's approve buttons. |
| Leave list | The page fires once before `getUserData` resolves, so the id arrives as the literal `"undefined"`. That is "nobody yet" and returns an empty list, not a 404. |
| Leave details | The dialog reads `total_FullDay_Leaves` / `total_HalfDay_Leaves`, or the `total_Extra_*` pair when `type` is not "leave". |
| Leave dates | `/leave-dates/{id}` returns the list as **`leave_dates`**, while a leave row nests the same list as **`leavedates`**. Both are sent. |
| Leave half days | Per-day values are `fullday` / `firstHalf` / `secondHalf`; the add dialog also writes `halfday`. All three are accepted and the half-day ones count as 0.5. |
| Leave delete | `id` is always a **list**, even for one row — the table is multi-select. |
| Leave scoping | Without people access an employee reads and withdraws only their own leave, and only while it is still pending. |
| Leave date edit | `/update-leave-date` takes three **buckets** — `fullDayLeaves: [id]`, `firstHalf: [{id}]`, `secondHalf: [{id}]` — not one date. The bucket decides the value; the `requested_leave_type` inside each entry is redundant and is not trusted. An approver's edit also settles `approved_leave_type`. |
| Leave date delete | Removing the last date of a request deletes the whole request (`is_last_leave`). |
| Attendance chart | `BarChar.js` states the rule: a full day is **525 minutes** and in-office time already excludes a fixed **13:30-14:30** lunch window. Lunch is subtracted whether it fell inside a session or in a gap. |
| Attendance chart | `total_in_minutes` is **null**, not 0, on a day with no punches — the chart greys a null day out but draws a 0 as a day worked badly. Days also carry `first_entry` / `last_event` as `HH:MM` strings, plus `lunch_minutes`, `gap_excl_lunch_minutes` and `miss_punch_count`. |
| Punching | `/start-working-on-project` carries three jobs. `punchInOut` means "**also toggle the punch**", not "punch in": the header's punch-out sends `{punchInOut: true}` with **no** project. Treating it as punch-in leaves people permanently punched in. |
| Punching | The work summary is rich text (Draft.js raw JSON), so `WorkingSession.note` and `TimeLog.note` are text columns, not varchar(255). |
| Employee detail | `/employee/{id}` is scoped: without people access you may only read your own record. It carries contact numbers, date of birth and salary dates. |
| Personal screen | Read-only by design — the client hides Submit/Cancel on `/personal-details` and disables Location, Employee Type, Gender and Probation. |
| Personal screen | `company_id` is a location **slug** (`ahmedabad` / `rajkot` / `work_from_home`), not a number. The party widget compares `company_id === "ahmedabad"`. The three rows must carry exactly those slugs. |
| Personal screen | Dropdowns label options from `department_name` and `role_name`, not `name`. The form seeds its pickers from `user.employee.role_id` / `department_id`, so the nested brief carries both. |
| Personal screen | `employment_type` is one of `permanent` / `apprenticeship` / `intern` / `trainee`. |
| Profile tabs | `/{resource}/{id}` means the **employee** on GET (an employee-scoped list) and the **record** on PUT/DELETE. Payloads publish the array under `rows` plus, for two of them, `document` and `bank_details`. |
| Profile tabs | A non-numeric id must **fail**, not return an empty 200. These pages fire twice — once with the real id, once with the literal "undefined" — and an empty success landing second wipes the rows already loaded. |
| Profile tabs | The address table's column id is `Address_type` (capital A) and it composes `district` into the displayed address. |
| Profile tabs | Scoped: without people access you read and edit only your own. These rows hold bank accounts, ID documents and home addresses. |
| Profile tabs | Deleting goes through the **collection** path with the id in the body, as a list (the tables delete a checkbox selection). The reply must carry `deleted_id` in the same shape, because the list splices the row out instead of refetching. |
| Profile tabs | `employee_id` is ignored on update — the client sends it, but honouring it would let someone move their own record onto a colleague. |
| Address | The radio values are `permanent` / `present`, and there is a `google_map_link` field. |
| Previous Experience | Carries `add_by_admin`, set from the submitter's own access level. |
| Bank Details | The save sends no `employee_id` on the self-service page (it only has one in the admin view), so the update must tolerate its absence. |
| Technologies | Stored on the **employee** as comma-joined `name-proficiency` pairs (`React-80,Django-65`) in `technologies` and `primary_technology`. The tab reads them off the body root; every other screen reads `data.employee`, so both are published. |
| Documents | `data.document` is an **object keyed by slot**, not a list: `aadhar_card`, `pan_card`, `driving_licence_card`, `esic_number`, `passport_photo`, `cheque_photo`, `latest_graduation_certificate`, each with a `<slot>_url` twin. Free-form uploads come back under `otherDocument` as rows of `id` / `document_name` / `url` / `document_url`. |
| Documents | Each fixed slot holds one document, so uploading supersedes what was there; "other" uploads stack. Deleting is a **PUT** to `/document/{employee id}` naming the slot, with `id` set only for an "other". |
| Documents | The upload sends `Authorization: Bearer <token>`, unlike every other call, which sends the bare token. |
| Credentials | `/get-credential/` is **"Your Credentials"**: only what the employee in `id` owns. Things shared *with* you come from `/shared-credential-list`. Returning everything here puts the whole company's secrets in an intern's own tab. |
| Credentials | Every form field is kept as a JSON string in `text`; only `title`, `type` and `url`/`host` are denormalised for the table. The modal does `JSON.parse(text)`. |
| Credentials | `type` must never be null — the table calls `type.charAt(0)` with no guard. |
| Credentials | Create and update are **multipart**: the fields plus `credential_file` attachments, with `deletedFiles` naming what an edit dropped. |
| Credentials | The shared tab's rows are **share records wrapping a credential** (`row.credential.title`), flagged `shared: true`; the pinned tab merges both lists and tells them apart by that flag. |
| Credentials | Pinning sends the state it wants (`pinned: true/false`), not a toggle, and pins are per viewer. A **shared** credential pins by the **share's** id through `/pin-credential-sharing/`. |
| Credentials | The share dialog reads existing access from `credential_sharings` and removes a row by that row's own id, with `POST /remove-credential-access/{share id}`. |
| Credentials | `onSuccess` reads `data.credential` everywhere: the **object** for create/update/share/remove-access, but the **id** for delete, because `deleteAction` matches rows by id. |
| Leave balance | The sidebar's Leave → Balance is `/balanceleave`, the employee ledger. `/leave-balance` is a different, admin-only payroll sheet. |
| Leave balance | `/excel-leave-employee/{employee}?year=` publishes its rows under **`leaveBalance`**, one per month of the financial year, which runs **April to March** and is named by the April it opened. |
| Leave balance | Numbers go out as floats: the summary card sums them (`acc + m.leave_taken`), so decimal strings would concatenate instead of adding. |
| Leave balance | The ledger is personal — without people access you read only your own. |
| Leave balance | Rows are derived on read, so approving, rejecting or withdrawing a leave shows up immediately; `/leave-balance-recompute` rebuilds them for the same reason. |
| Leave | An employee may withdraw their own leave only while it is still **pending**; an approved day is already counted, so removing it takes people access. |
| PMS | Not a page of its own: the sidebar item opens the last-selected project's board at `projects/{id}/detail`, falling back to a "select a project first" warning. |
| PMS | The card drawer renders one merged feed from **`data.actions`** — comments and activity together — and tells them apart by whether an entry carries a `comment` key. An activity entry must therefore omit the key entirely, since `comment === ""` also counts as a comment. |
| PMS | Feed entries need `user_id` (the **user**, not the employee), a nested `employee`, and `comment_file` / `comment_file_url`. `employee.first_name[0]` is read unguarded, so a name is never empty. |
| PMS | A comment posts **multipart**: `comment`, `user_id`, `project_id`, `task_id`, repeated `comment_file` and repeated `mention_id`. An edit also sends `old_comment_file` for the attachments it kept. |
| PMS | The feed shows "(edited)" whenever `createdAt !== updatedAt`, and `auto_now`/`auto_now_add` land microseconds apart, so a new comment has to have the two aligned. |
| PMS | `DELETE /task/{id}` is two actions in one: with `is_archive` it archives (and the archive drawer shows it); without, the task goes for good. |
| PMS | The card's own paperclip attaches to the **comment**; the drawer's Attachments dropzone attaches to the **task**. Two different tables. |
| PMS | The due-date picker sends `date.toISOString()`, so a plain `DateField` rejects it — the field has to take the date part of a full ISO datetime. |
| PMS | The toolbar's search sends `q` to `/board` and expects the **tasks** filtered, not the boards: every column stays, holding only the matches. |
| PMS | Adding people to a project is a **batch**: `{project_id, project_employee: [{employee_id, role, notes}, ...]}`, not a flat record. The dialog sometimes hands over the whole project instead of its id. |
| PMS | The Time Logs dialog reads **`logs`**, groups by `date` then by person, and sums `total_time_in_seconds` and `time_logged` (**milliseconds**). Its range arrives as `startDate`/`endDate` in `DD-MM-YY`. |
| PMS | The "my tasks" toggle sends `user_only=true` to `/board` and is remembered per project in `localStorage.project_me_mode`. |
| PMS | The project Notes dialog is a Draft.js editor and runs `JSON.parse` on `employee_notes`, so the value must be a Draft raw state — plain text takes the screen down. The server wraps anything that is not already one. |
| PMS | Boards are react-beautiful-dnd droppables keyed by board id; a drag posts the move through the same `PUT /task/{id}` as `new_board_id` + `new_index`. |
| Interviews | A recruiter surface: without people access the route bounces to the dashboard, and the API returns nothing. |
| Interviews | `status` is stored as the **label the dialog shows**: Shortlisted, Interview, Rejected, Contact in Future, Offered, Joined, Cancelled. Mode is `online` / `offline`. |
| Interviews | `interview_time` arrives on a **12-hour clock** (`03:13 PM`), which a plain `TimeField` rejects. |
| Interviews | The interviewer posts as **`employee_id`** and reads back as a nested **`employee`** object (`first_name` / `last_name`); the table's column is `type: "child"` on it. |
| Interviews | The candidate reads as `candidate_name` in the form and `name` in the table, and the Email column reads `candidate_email_sent_at`. |
| Interviews | `/interview` is what is still upcoming, `/past-interview` what is behind us — one record set split by `interview_date`. |
| Interviews | Deleting takes the checkbox selection as a **list**, and replies with `deleted_id`. |
| Interviews | Creating opens a confirm step offering "Create Without Email" or "Create And Send Email"; the send only stamps `candidate_email_sent_at`, since there is no SMTP (see LIMITATIONS.md). |
| Feedback | The screen reads `data.feedback.rows` and then `data.feedback.count` **unguarded**, so the nested object must always be published. It is a read-only inbox — list, count and mark-read, with no delete. |
| General Attendance | The grid keys rows with `getRowId={(row) => row.emp_code}`, and the client runs that through **`parseInt`** first. A blank or alphabetic code becomes `NaN`, every row collides, and the screen renders blank — so `emp_code` must always be present and numeric. |
| Interviews | The pipeline is **scoped, not hidden**: the screen sends the viewer's own employee id when they are not an admin, so an interviewer sees the interviews they are conducting. Returning nothing was wrong; returning everyone's is a leak. |
| Party | The ordering popup reads `data.title` and maps `data.data` (`id`, `item_name`, `party_id`), and does `.slice(0, -1)` on that list — so the menu carries a trailing sentinel entry to be dropped. `/find-party` publishes the viewer's own choice under `data`. |
| Authorization | Scoping a list view is not enough. Every **mutation** and **by-id detail** route has to be gated too, because the client sends ids and flags in the body and the server trusted them. See `tests/smoke_authz.py`. |
| Knowledge transfer | A two-sided workflow, so the gates are per role on the record, not per screen: only the sender writes, only the receiver accepts and completes, and content freezes on acceptance. A transfer you are not on is a **404**, not a 403 — whether two colleagues have one open is not a third party's business. |
| Timesheet | Reviewing and writing are different powers: the employee owns the hours and HR owns the decision, so HR reads every sheet but gets a **403** on the write routes. Rows freeze on submission; a rejected month is editable again, because that is what rejecting it was for. Somebody else's sheet is a **404**. |
| Salary slips | The only files in the system that never touch `MEDIA_ROOT`. They are written to `PRIVATE_ROOT`, which nothing serves, and come back through `salary-slip-download` after a permission check — `/media/` has no authentication and a payslip is the one file where that is unacceptable. Only the employee may acknowledge their own. |
| Authorization | `is_admin` unlocks every other permission gate, so no endpoint may let a user set it on themselves — `PUT /user/{id}` and `/user-flag-manage/{id}` both allowed exactly that. |
| Authorization | Project work (boards, tasks, the activity feed) is fenced to the people on that project, via `core.permissions.may_see_project`. |
