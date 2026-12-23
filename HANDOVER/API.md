# SURHRMS API reference

Base URL: `http://localhost:8008/api` (LAN: `http://192.168.1.179:8008/api`).

Every path below is relative to that base. Import
`postman/SURHRMS.postman_collection.json` to call them.

## Before anything else

| Rule | Why it matters |
|---|---|
| `Authorization: <token>` — **no `Bearer`** | The recovered client sends the bare token. Five upload routes are the exception and do send `Bearer` — they are marked below. |
| Response bodies are **flat** — no `{data: ...}` wrapper | `easy-redux-http-call` puts the raw body in `state.data`, so a wrapper would push every field out of reach. |
| A business failure is **HTTP 200** with `status: false` | The client treats *any* 401 as an expired session and logs out. Only auth failures may 401. |
| Lists return `{rows, count}` with a **0-based `page`** | The client's pagination middleware treats `page === 0` as a fresh load. |
| Errors are `{"error": {"message": "..."}}` plus a top-level `message` | Some screens read the raw body, others read through the redux wrapper. Both depths are populated. |
| Deletes return `deleted_id` | `deleteAction(id)` matches the row to drop by that id. |
| Identity for AskHR comes from the token | There is deliberately no employee id parameter on `/assistant/chat`. |

243 routes.

## Auth

| Method | Path | What it does |
|---|---|---|
| `POST` | `/login` | `AI_login` posts {loginOremail, password} and stores data.token / data.refreshToken. |
| `POST` | `/refresh-token` | Called directly by the fetch interceptor, outside the redux layer, so it reads `json.status`, `json.token` and `json.refreshToken` at the top level. |
| `GET` | `/getuser` | The signed-in user plus their employee record, role and access flags. The client calls this right after login and on every reload to decide which menu items to render. |
| `POST` | `/check-token` | Validates the token in the Authorization header. Returns `status: true` when it is still good. |
| `POST` | `/forgot-password` | Emails a reset link. Body: `{email}`. Always returns 200 so an attacker cannot use it to discover which addresses exist. |
| `POST` | `/reset-password-token-check` | Checks a reset token is unused and unexpired before the client shows the new-password form. |
| `PUT` | `/reset-password/{token}` | Sets a new password from a reset link. Body: `{password, confirm_password}`. |
| `POST` | `/change-password` | Changes the signed-in user's own password. Body: `{old_password, new_password}`. |

## Employees

| Method | Path | What it does |
|---|---|---|
| `GET` | `/employee/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/employee/{pk}` | GET one employee's full profile. PUT updates it — HR may write any field; an employee editing their own record may only write the self-editable allowlist (contact details, DOB, gender, chat handles, technologies), everything else is silently dropped. DELETE soft-deletes. |
| `GET` | `/deleted-employee/` | The "Archived" tab on the employee screen. |
| `PUT` | `/upload-image/{pk}` | Replaces an employee's profile photo. **multipart/form-data** (fields: `image`). Sent with `Authorization: Bearer <token>`, unlike every other call. |
| `GET` | `/employee-with-name` | Lightweight rows for the name dropdowns.  `onSuccess: (data) => data.employee` puts the array straight into redux state, and the callers then `.map` it reading `first_name`/`last_name`, so those keys are what the payload must carry. |
| `GET` | `/find-employee-from-easy-time-id/{pk}` | Looks an employee up by their biometric device id (`easy_time_id`). Used to map punch rows to people. |
| `GET` | `/celebration` | Birthdays and joining anniversaries inside the next week.  Compared on month/day so the year of birth or joining is irrelevant. |
| `POST` | `/add-slack-id` | Stores the Slack member id for an employee. Body: `{employee_id, slack_id}`. |
| `POST` | `/technical-employee-view` | Employees grouped for the technical view; filters by department ids. |
| `GET` | `/project-access-employee` | Employees whose role carries project access — the picker used when adding people to a project. Returns them under `employee_list`. |
| `POST` | `/send-notification-to-employee` | Create in-app notifications, and push them where a subscription exists.  Push delivery is best-effort: a dead endpoint is removed rather than failing the request, because the in-app notification has already landed. |

## Departments

| Method | Path | What it does |
|---|---|---|
| `GET` | `/show-department/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE POST` | `/department` | `/department` takes both the create and the delete.  The client deletes with DELETE /department and the id in the body, not in the path, so both verbs share one route. |
| `PUT` | `/department/{pk}` | Renames a department. HR only. |

## Roles

| Method | Path | What it does |
|---|---|---|
| `GET` | `/show-role/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `GET` | `/parent-role/` | Concrete view for listing a queryset. |
| `POST` | `/senior-role/` | Roles above the one given, so a junior cannot be made their own senior. |
| `POST PUT` | `/assign_senior/` | Set an employee's reporting line.  Rejects a cycle: making A report to B when B already reports (directly or not) to A would make the org chart recurse forever. |
| `GET` | `/assign_senior/{pk}` | The reporting line for one employee. |
| `DELETE POST` | `/role` | `/role` takes both the create and the delete (id in the body). |
| `PUT` | `/role/{pk}` | Updates a role, including its access flags. HR only — a role carries the permission bits, so this is a privileged route. |

## Users + Dashboard

| Method | Path | What it does |
|---|---|---|
| `GET` | `/userlist` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `POST` | `/user` | Create a login, and the employee record behind it.  The two are made together because every screen reaches the employee through `user.employee`; a user without one renders a blank profile. |
| `DELETE GET PUT` | `/user/{pk}` | GET, PUT or soft-DELETE a login account (as opposed to the employee record it points at). |
| `PUT` | `/user-flag-manage/{pk}` | Toggles a single boolean on the user; the client sends {flag, value}. |
| `POST` | `/user-join/` | A new joiner setting their own password from an invite token. |
| `PUT` | `/submit-form` | Mark the new-joiner form complete, which unlocks the rest of the app. |
| `POST` | `/invite` | Issue a join token for an employee.  Delivery is a deployment concern, so the token is returned and logged rather than emailed. |
| `GET` | `/getDetails` | `/getDetails` -> {count: {...}}.  The client hides a card whose count is 0, so a slice that is not relevant to this user simply does not render. The `*Personal` figures drive the employee-only dashboard: "My Projects" and "This Month's Leaves". |
| `GET` | `/global-search` | The header search: employees, projects and credentials in one payload. |

## Employee Profile

| Method | Path | What it does |
|---|---|---|
| `DELETE POST` | `/address` | POST creates an address row. DELETE removes one by `{id}` in the body. |
| `GET` | `/address/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/address/{pk}` | Addresses for employee `{pk}` — GET lists them, PUT updates by `{id}` in the body, DELETE removes. |
| `DELETE GET PUT` | `/address/{pk}/` | Same as `/address/{pk}` — the client sends both spellings, so both are routed. |
| `DELETE POST` | `/bankdetails` | POST creates a bank account row. DELETE removes one by `{id}`. |
| `GET` | `/bankdetails/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/bankdetails/{pk}` | Bank accounts for employee `{pk}`. |
| `DELETE POST` | `/eduction` | POST creates an education row. DELETE removes one by `{id}`. (The misspelling is the original API's, kept so the recovered client works unchanged.) |
| `GET` | `/eduction/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/eduction/{pk}` | Education history for employee `{pk}`. |
| `DELETE GET PUT` | `/eduction/{pk}/` | Same as `/eduction/{pk}` — trailing-slash alias the client also sends. |
| `DELETE POST` | `/work` | POST creates a previous-employment row. DELETE removes one by `{id}`. |
| `GET` | `/work/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/work/{pk}` | Work history for employee `{pk}`. |
| `DELETE GET PUT` | `/work/{pk}/` | Same as `/work/{pk}` — trailing-slash alias the client also sends. |
| `DELETE POST` | `/nominee` | POST creates a nominee row. DELETE removes one by `{id}`. |
| `GET` | `/nominee/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/nominee/{pk}` | Nominees for employee `{pk}`. |
| `DELETE GET PUT` | `/nominee/{pk}/` | Same as `/nominee/{pk}` — trailing-slash alias the client also sends. |
| `DELETE POST` | `/document` | Documents arrive as multipart, so the file has to be pulled off `request.FILES` rather than validated as a plain field. **multipart/form-data** (fields: `file`, `employee_id`, `document_type`). |
| `GET` | `/document/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/document/{pk}` | `/document/{employee id}`.  The screen does not read a list of rows: it reads `document.<slot>_url` for each of its seven fixed cards, and `otherDocument` for the free-form ones. Deleting is a PUT naming the slot, with `id` only for an "other". |
| `DELETE GET POST PUT` | `/technology` | An employee's skills.  Setting `is_primary` clears the flag on their other rows, so the "primary technology" column always resolves to one value. |
| `GET` | `/technology/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |

## Leave

| Method | Path | What it does |
|---|---|---|
| `DELETE POST PUT` | `/leave` | `/leave` carries create, update and delete; the id travels in the body. |
| `GET` | `/leave/{pk}/` | `/leave/{id}/` — id is the employee, or 0/absent for everyone. |
| `GET` | `/leave-request-details/` | Same list, used by the approver screen; acknowledgement state matters there so unacknowledged requests come first. |
| `GET` | `/pending-leave-request` | `/leave/{id}/` — id is the employee, or 0/absent for everyone. |
| `PUT` | `/update-leave-status/{pk}` | Approve or reject a request, and stamp each day's approved type.  The client sends the whole `leave` array back with `approved_leave_type` already decided per day, so those values are trusted and written through. |
| `PUT` | `/acknowledge-leave/{pk}` | Marks a leave request as seen by the approver without deciding it yet. |
| `GET` | `/leave-dates/{pk}` | The per-day breakdown of a leave request (full day / half day). |
| `PUT` | `/update-leave-date` | Rewrite the per-day types of one request.  The editor posts three buckets rather than one date:      {leave_id, fullDayLeaves: [id, ...],      firstHalf:  [{id, requested_leave_type}, ...],      secondHalf: [{id, requested_leave_type}, ...], is_admin}  The bucket decides the value, so the `requested_leave_type` inside each entry is redundant and is not trusted. An approver's edit also settles `approved_leave_type`; an employee editing their own pending request only changes what they are asking for. |
| `DELETE` | `/delete-leave-date` | Removes one day from a leave request. Body: `{id}`. |
| `GET PUT` | `/leave-balance` | `/leave-balance` serves both the list and the update. |
| `GET` | `/leave-balance-sheet` | Same data, one row per employee for the year, including employees who have no balance row yet. |
| `PUT` | `/leave-balance-recompute` | Rebuild `used` for everyone in a year from approved requests. |
| `GET` | `/excel-leave-employee/{pk}` | `/excel-leave-employee/{employee}?year=` — the Balance screen's ledger.  `year` names the financial year by the April it opened, and the rows come back under `leaveBalance`, which is what the screen reads. |
| `GET POST` | `/excel-leave` | GET lists parsed rows; POST accepts a workbook and parses it.  Parsing is tolerant: a sheet with unexpected columns produces discrepancies rather than a 500, because these files are maintained by hand. **multipart/form-data** (fields: `file`). |
| `PUT` | `/excel-leave/{pk}` | Corrects one row of an imported leave spreadsheet. |
| `GET` | `/excel-leave/uploads` | History of leave spreadsheet imports. |
| `GET` | `/excel-leave/discrepancies` | Rows where the imported sheet disagrees with the computed balance. |
| `PUT` | `/excel-leave/discrepancies/{pk}/resolve` | Resolve by taking the sheet's figure, unless the caller says otherwise. |
| `GET` | `/get-holidays` | The declared holiday calendar. Returned twice in the body — as `data` and as `data.holidays` — because two screens read it differently. |
| `GET` | `/leave-calendar` | Month view: approved leave per day, who is on notice, whose birthday.  `LeaveCalendar.js` indexes `data.leavesByDate[dateStr]` and iterates `data.noticePeriod` without guarding either, so both keys are always present. |
| `POST` | `/holidays` | Declares a holiday. Body: `{name, date}`. HR only. |
| `DELETE PUT` | `/holidays/{pk}` | PUT renames or moves a holiday; DELETE soft-deletes it. Note AskHR answers from this calendar, so an edit here changes what the assistant tells people. |

## Attendance

| Method | Path | What it does |
|---|---|---|
| `POST` | `/punch-in-or-out` | Toggle: the direction follows whatever the last punch today was. |
| `POST` | `/punch-out-all-employee` | Punches out everyone still marked in — the end-of-day sweep. |
| `POST` | `/punch-analysis` | Per-employee gap analysis for one day, as the chart screen expects. |
| `POST` | `/employee-punch-detail` | `onSuccess: (data) => data.days` — one summary per day in the range. |
| `POST` | `/employee-attendance-data` | One employee's totals over a range. |
| `POST` | `/all-employee-attendance-data` | Everyone's totals for a single day. |
| `POST` | `/monthly-attendance-report` | Per-employee totals for a month, for the export. |
| `GET` | `/live-attendance` | Who is currently punched in, and what they are working on. |
| `GET` | `/absentees` | Today's absences, plus the next working day's.  The dashboard shows "Tomorrow's absentees", skipping the weekend, so the next day is computed the same way the UI labels it.  Scoped: the widget has no permission check of its own and simply hides on an empty payload, so an employee without people access gets nothing rather than the whole company's absence list. |
| `POST` | `/employee-forgot-punch` | Add a punch the employee missed, at the hour and minute they give. |
| `POST` | `/send-forgot-puch-mail` | Notify the employee that a punch is missing. |
| `GET` | `/missed-punch-alert/today` | Raise and return today's alerts for this viewer.  Alerts are generated on read rather than by a job, so the screen is correct without a scheduler running. |
| `GET` | `/missed-punch-alert/history` | Past missed-punch alerts. |
| `POST` | `/missed-punch-alert/add-leave` | Turn a missed-punch day into a half-day leave request. |
| `GET` | `/get_ip_setting` | The office IP allowlist that punching is restricted to. |
| `POST` | `/admin-setting` | Updates attendance settings (office IP, work hours). |

## Projects

| Method | Path | What it does |
|---|---|---|
| `DELETE POST` | `/project` | POST creates a project, optionally with its first members in `project_employee`. DELETE soft-deletes by `{id}` — members only. |
| `GET` | `/project/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `PUT` | `/project/{pk}` | Updates a project's title, prefix, description or status. |
| `GET` | `/project-names` | Id and title for the project dropdowns.  Rows carry `project_id`, which is the key the picker maps over. An employee-only viewer sees just the projects they are on — the dropdown switches the board, so listing projects they cannot open would dead-end. |
| `POST` | `/upload-logo` | Project logo upload. **multipart/form-data** (fields: `logo`). Sent with `Authorization: Bearer <token>`, unlike every other call. |
| `POST` | `/upload-logo/` | `ProjectAddandEditPopup` reads `data.logoUrl` off the response. **multipart/form-data** (fields: `logo`). Sent with `Authorization: Bearer <token>`, unlike every other call. |
| `POST` | `/uploadCV` | `InterviewAddAndUpdate` reads `logoUrl` and splits `cv_location` on "/", so the stored path must keep its folder prefix. **multipart/form-data** (fields: `document`). Sent with `Authorization: Bearer <token>`, unlike every other call. |
| `POST` | `/document-upload/{document_type}/{pk}` | `pk` here is the **user** id, not the employee id — `Document.js` falls back to `user.id` when no employee is in context. **multipart/form-data** (fields: `document`, `document_name`). Sent with `Authorization: Bearer <token>`, unlike every other call. |
| `DELETE POST` | `/project-employee` | Adding people to a project arrives as a batch.  The dialog posts `{project_id, project_employee: [{employee_id, role, notes}, ...]}` — one row per person — rather than a flat record. |
| `GET` | `/project-employee/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/project-employee/{pk}` | One project membership row — GET, PUT (change role) or DELETE (remove from project). |
| `GET` | `/show-employee/{pk}` | `/show-employee/{id}` — id is the **employee**, not the project.  This is the "My Projects" screen: one row per project the person is on. `onSuccess: (data) => data.employee` makes `body.employee` the redux state, and the table then maps `state.data.rows`, so the array has to sit inside an object under `employee`. |
| `GET` | `/project-members/{pk}` | Members of one project, for the project-side screens. |
| `GET` | `/project-tree-view` | Members nested under their senior, for the org-chart component.  Anyone without a senior, or whose senior is not on the project, becomes a root so nobody disappears from the chart. |
| `POST` | `/create-employee-notes` | The Notes dialog on "My Projects".  `id` is the membership row, and the body is the rich-text HTML the Draft editor produced. |
| `POST` | `/start-working-on-project` | Switch the working project, and optionally toggle the attendance punch.  The client uses this one endpoint for three things:  * tick a project       -> `{project_id, punchInOut: !is_login}` * untick it            -> `{project_id: null}` * punch out for the day-> `{punchInOut: true}` with **no** project  So `punchInOut` means "also toggle the punch", not "punch in": the direction follows the employee's current state, exactly as the header button does. Treating it as punch-in left people permanently punched in. |
| `GET` | `/find-employee-name-from-project` | `/find-employee-name-from-project` — the card dialog's member picker.  It reads `data.project[0].projectemployees` with no guard on the index, so the payload is a one-element list holding the project and its membership rows, each nesting the employee. |
| `GET POST` | `/board` | GET lists a project's Kanban columns with their cards (`?project_id=`, plus optional `q=` search and `user_only=true`). POST creates a column. |
| `DELETE PUT` | `/board/{pk}` | Renames or deletes a Kanban column. |
| `GET` | `/archive` | The archive drawer.  It reads `data.board` and compares its length against `data.total` to decide whether to load more, so `total` is the unpaged count while `board` holds only the current page. Archived boards and tasks share the list; each row carries a `type` so the drawer can tell them apart. |
| `DELETE GET PUT` | `/task/{pk}` | `/task/{id}` means two things depending on the verb.  GET treats the id as a project and returns its tasks; PUT and DELETE treat it as the task itself. That is how the client uses it, so the dispatch lives here rather than in the URL map. |
| `POST` | `/task` | Creates a card. Body: `{board_id, title, description}`. |
| `PUT` | `/task-file/{pk}` | Attaches a file to a card. **multipart/form-data** (fields: `file`). |
| `PUT` | `/task-resend/{pk}` | Send an archived task back to a board.  Named "resend" in the API, but the archive drawer's "Send to board" is its only caller: it posts the target `board_id` and the `index` to drop it at. |
| `GET` | `/task-actions` | The card's feed: comments and activity in one stream under `actions`.  The drawer renders `data.actions`, telling the two apart by whether an entry carries a `comment` key. |
| `GET POST` | `/task-assignment` | GET lists who is on a card; POST assigns people. Body: `{task_id, employee_ids: []}`. Guarded — you must be able to see the task. |
| `DELETE` | `/task-assignment/{pk}` | Removes one person from a card. |
| `PUT` | `/task-assignment-working-member` | Who on this task is actively working it. |
| `GET POST` | `/task-comment` | GET lists a card's comments; POST adds one. Body: `{task_id, body}`. **multipart/form-data** (fields: `comment`, `user_id`, `project_id`, `task_id`, `comment_file`, `mention_id`). |
| `DELETE PUT` | `/task-comment/{pk}` | Edits or deletes a comment. |
| `POST` | `/mark-as-read-comment` | Marks a card's comments as read for the caller. |
| `DELETE GET POST` | `/label` | `/label` serves all three verbs.  The card dialog GETs it and reads `data.labels`, so the array is returned under that key as well as the generic `rows`. |
| `GET` | `/label/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/label/{pk}` | GET, PUT or DELETE one label. |
| `GET POST` | `/task-label-relations` | GET lists label-to-card links; POST tags a card. Body: `{task_id, label_id}`. |
| `DELETE` | `/task-label-relations/{pk}` | Removes a tag from a card. |
| `GET` | `/priority` | The fixed priority list the card form renders. |
| `GET` | `/project-time-logs` | The project's Time Logs dialog.  It publishes rows under `logs`, groups them by `date` and then by person, and sums `total_time_in_seconds` and `time_logged` (milliseconds). The date range arrives as `startDate`/`endDate` in `DD-MM-YY`. |
| `GET` | `/project-time-spent` | Minutes per project, used by the pie chart. |
| `GET` | `/employee-wise-logs` | Time logged per employee. |
| `GET` | `/project-wise-logs` | Time logged per project. The per-employee totals come back under `EmployeeTotalTimeLogs`. |
| `GET` | `/project-task-wise-logs` | Time logged per card. |

## Interviews

| Method | Path | What it does |
|---|---|---|
| `GET` | `/interview` | Upcoming: today or later, or no date set yet. |
| `GET` | `/past-interview` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `POST` | `/create-interview` | Schedules an interview. Body: `{name, email, main_technology, interview_date, status}`. |
| `PUT` | `/update-interview/{pk}` | Edits a scheduled interview. |
| `DELETE` | `/delete-interview` | Deletes interviews. Body: `{id: [..]}` — a list, even for one. |
| `POST` | `/send-interview-email/{pk}` | Emails the candidate their invite. |
| `PUT` | `/feedback-from-employee/{pk}` | Records the interviewer's verdict. Body: `{status, review}`. |

## Credentials

| Method | Path | What it does |
|---|---|---|
| `GET` | `/get-credential/` | "Your Credentials": the ones this employee owns.  The screen sends `id` as the employee whose vault it is showing and renders the rows straight into that tab, so this must not return anyone else's. Credentials shared *with* you come from `/shared-credential-list` instead. |
| `POST` | `/create-credential/` | The modal posts multipart: every form field JSON-encoded in `text`, plus `credential_file` attachments. **multipart/form-data** (fields: `title`, `type`, `url`, `text`, `credential_file`). |
| `PUT` | `/update-credential/{pk}` | Edits a stored credential. Owner or HR only. **multipart/form-data** (fields: `title`, `type`, `url`, `text`, `credential_file`, `deletedFiles`). |
| `DELETE` | `/delete-credential` | Deletes a credential. Body: `{id}`. |
| `POST` | `/share-credential/` | The dialog sends `credential_id` and `share_credential_employee_id`, a list of the employees that should have access. |
| `GET` | `/shared-credential-list` | "Shared Credentials": what other people have shared with this viewer.  Rows are the share records, each wrapping its credential — the tab reads `row.credential.title` and tells the shape apart by `row.shared`. |
| `POST` | `/remove-credential-access/{pk}` | `pk` is the share row's own id — that is what the chip deletes with. |
| `PUT` | `/pin-credential/` | Toggle this viewer's pin. Pins are per employee, so two people can pin different credentials without affecting each other. |
| `PUT` | `/pin-credential-sharing/` | The shared tab pins by the **share's** id, not the credential's. |

## Announcements

| Method | Path | What it does |
|---|---|---|
| `GET` | `/get-publicAnnouncement/` | Announcements for the banner strip. |
| `DELETE POST` | `/publicAnnouncement` | POST publishes an announcement (`is_popup` makes it a modal). DELETE removes one by `{id}`. HR only. |
| `PUT` | `/publicAnnouncement/{pk}` | Edits an announcement. HR only. |
| `GET` | `/publicPopupAnnouncement/` | Popups this viewer has not dismissed yet. |
| `PUT` | `/publicPopupAnnouncementUpdate/` | Mark a popup as seen, so it stops interrupting. |
| `GET` | `/get-all-announcement/` | The header's notification dialog.  It reads `data.announcement.length` without guarding the key, so the array must always be present even when empty. |
| `PUT` | `/read-announcement/` | Marks an announcement read for the caller. Body: `{id}`. |

## Incidents

| Method | Path | What it does |
|---|---|---|
| `POST` | `/incident` | Logs a disciplinary or safety incident. HR only. |
| `GET` | `/get-all-incidents` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `GET` | `/get-incident/{pk}` | One incident. |
| `PUT` | `/update-incident/{pk}` | Edits an incident, including closing it (`{status: "resolved"}`). |
| `PUT` | `/delete-incident/{pk}` | A PUT, not a DELETE: the client soft-deletes and records who did it. |
| `GET` | `/get-incident-employee` | Employees who have at least one incident, for the filter dropdown. |

## Handover

| Method | Path | What it does |
|---|---|---|
| `GET` | `/get_all_handover_emp_list` | Everyone currently serving notice, with their handover progress. |
| `GET` | `/get_handover_emp_list/{pk}` | One leaver's handover notes. |
| `POST` | `/create_handover_emp_notes/{pk}` | `pk` is the employee handing over. |
| `PUT` | `/update_handover_emp_notes/{pk}` | Edits a handover note or accepts it (`{accepted: true}`). |
| `PUT` | `/upload_handover_file/{pk}` | Attaches a file to a handover note. **multipart/form-data** (fields: `file`). |
| `PUT` | `/delete_handover_file/{pk}` | Removes a handover attachment. |

## Notifications

| Method | Path | What it does |
|---|---|---|
| `DELETE GET` | `/get-all-notification/` | GET the caller's notifications; DELETE clears them. |
| `DELETE` | `/delete-notification/` | Deletes one notification. Body: `{id}`. |
| `POST` | `/employee-push-notification/{employee_id}` | Store a browser push endpoint.  The client posts the whole `PushSubscription` object from the Push API, so the keys arrive nested under `keys`. |

## Assistant

| Method | Path | What it does |
|---|---|---|
| `POST` | `/assistant/chat` | One AskHR turn, answered in a single response. Body: `{message}`. Returns `{reply, citations, action, tools_used}`. Identity comes from the token — there is deliberately no employee id parameter, so nobody can ask about anyone else. |
| `POST` | `/assistant/attachment` | Stage a file the employee dropped into the chat.  Nothing is filed here. The employee still has to say what the file is, and the assistant still has to check whether that slot is already taken, so this only parks the bytes against its owner. **multipart/form-data** (fields: `file`). |
| `POST` | `/assistant/chat/stream` | The same turn as `chat`, reported as it happens.  Server-sent events rather than a websocket: the traffic is one-way and short-lived, so a websocket would be machinery for nothing. Each event is one JSON object; `plan` lists the steps the model has committed to, `step` moves one along, `done` carries the reply. |
| `GET` | `/policy-documents` | The policy library: every uploaded document with its version, status and section count. HR only. |
| `POST` | `/policy-document/upload` | Upload a policy, or replace one by passing `id`.  Replacing supersedes rather than overwrites: the old row is deactivated and kept, so an answer given last month can still be explained against the document that was live when it was given. **multipart/form-data** (fields: `file`, `title`, `doc_version`, `effective_from`). |
| `POST` | `/policy-document/reingest` | Re-parses a stored file, e.g. after an extraction fix. Body: `{id}`. |
| `POST` | `/policy-document/set-active` | Takes a document in or out of the corpus AskHR reads. Body: `{id, is_active}`. |
| `POST` | `/policy-document/delete` | Soft-deletes a policy document. Body: `{id}`. |
| `GET` | `/policy-document/sections` | What the assistant actually sees, so HR can check a bad answer. |

## Knowledge Transfer

| Method | Path | What it does |
|---|---|---|
| `GET` | `/knowledge-transfer/` | The caller's transfers, newest first.  `direction=sent\|received` splits the two tabs; `status` and `q` filter within one. HR may pass `scope=all` to see the whole organisation's, which is what makes this a record rather than a private inbox. |
| `DELETE POST` | `/knowledge-transfer` | POST requests a transfer; DELETE removes one by `{id}` in the body.  Accepts JSON or multipart — multipart lets the create dialog send the files in the same request as the form, which is how the UI does it. |
| `DELETE GET PUT` | `/knowledge-transfer/{pk}` | GET reads it; PUT edits it (sender, before acceptance); DELETE removes it. |
| `GET` | `/knowledge-transfer-summary` | Counts for the sidebar badge and the page's header chips. |
| `PUT` | `/knowledge-transfer-respond/{pk}` | The receiver accepts or declines. Body: `{action: "accept"\|"decline", note}`. |
| `PUT` | `/knowledge-transfer-complete/{pk}` | The receiver signs off: they have the knowledge.  Only the receiver, and only from `accepted`. A sender who could close their own transfer would be certifying themselves, which is the habit this feature exists to replace. |
| `PUT` | `/knowledge-transfer-cancel/{pk}` | The sender withdraws a transfer that has not been completed. |
| `POST` | `/knowledge-transfer-file/{pk}` | Attaches a document.  The sender may keep adding material right up until the receiver signs off — a handover session usually turns up one more thing worth keeping. **multipart/form-data** (fields: `file`). |
| `DELETE` | `/knowledge-transfer-file-detail/{pk}` | Removes an attachment.  Only before the receiver accepts. After that the attachment is part of what they agreed to, and quietly removing it would falsify the record. |

## Timesheet

| Method | Path | What it does |
|---|---|---|
| `GET` | `/timesheet/` | The caller's monthly timesheets, newest month first.  `year` and `status` filter. HR may pass `scope=all` for the whole organisation's, which is what makes the review queue possible. |
| `DELETE POST` | `/timesheet` | POST creates the month's sheet; DELETE removes an empty draft.  POST takes `year` and `month`, defaulting to the current month. Asking twice for the same month returns the existing sheet rather than failing — the button is "open March", not "create a duplicate". |
| `GET PUT` | `/timesheet/{pk}` | GET the month with its entries grouped day-wise; PUT edits the note. |
| `GET` | `/timesheet-summary` | Counts and hours for the page's header chips. |
| `POST` | `/timesheet-entry` | Log a day's work.  `date` (YYYY-MM-DD, defaults to today) and `task_title` are required; `hours`, `description`, `work_type`, `project_id` and `task_id` are optional. The month's sheet is created automatically if it does not exist yet, so logging never needs a setup step. |
| `DELETE PUT` | `/timesheet-entry/{pk}` | Edit or remove one logged entry, while its month is still open. |
| `PUT` | `/timesheet-share/{pk}` | Share the month with HR. Rows freeze while it is shared.  There is nothing to approve: this hands HR a finished month, and the employee can take it back if they spot a mistake. |
| `PUT` | `/timesheet-unshare/{pk}` | Take the month back so it can be corrected, then share it again.  The owner's own escape hatch. With no approver in the loop, a sheet that froze permanently on sharing would strand anybody who mistyped an hour. |
| `GET` | `/timesheet-export/{pk}` | The month as a CSV download.  This is the one endpoint that does not return the flat JSON body — it returns `text/csv` with a filename, because the browser is meant to save it rather than the client parse it. |

## Salary Slips

| Method | Path | What it does |
|---|---|---|
| `GET` | `/salary-slip/` | Salary slips, newest month first.  An employee gets their own. People access gets everybody's, and may narrow with `employee_id`; `year` filters either. |
| `DELETE POST` | `/salary-slip` | POST publishes a slip to an employee; DELETE withdraws one.  People access only. Multipart: `salary_slip` (the file), `employee_id`, `month`, `year`, and optionally `gross_pay`, `deductions`, `net_pay` and `note`. Publishing the same employee's same month again replaces the file rather than adding a second slip. **multipart/form-data** (fields: `salary_slip`, `employee_id`, `month`, `year`, `gross_pay`, `deductions`, `net_pay`, `note`). |
| `GET` | `/salary-slip/{pk}` | One slip's details, without its bytes. |
| `GET` | `/salary-slip-summary` | Counts for the page's header chips, and the years that have slips. |
| `GET` | `/salary-slip-download/{pk}` | The slip's file, as a download.  The only route to these bytes. Returns the file itself, not a JSON body. |
| `PUT` | `/salary-slip-acknowledge/{pk}` | Mark your own slip as received.  Only the employee it belongs to, and only once — HR acknowledging on somebody's behalf would make the record worthless. |

## Feedback

| Method | Path | What it does |
|---|---|---|
| `POST` | `/create-feedback` | Submits the employee feedback form. |
| `GET` | `/get-feedback` | The feedback inbox. HR only. |
| `GET` | `/get-feedback-count` | Unread feedback count for the sidebar badge. |
| `POST` | `/read-feedback` | Marks a feedback entry read. |
| `POST` | `/send-bug-or-suggetions` | Bug or suggestion from the help menu. Body: `{text, type}`. (Spelling is the original API's.) |

## Party

| Method | Path | What it does |
|---|---|---|
| `POST` | `/party` | Creates a party poll with its options. Body: `{title, items: [..]}`. |
| `GET` | `/find-party` | The party currently taking orders, if any. |
| `GET` | `/get-party` | The open party, for both the voting popup and the results screen.  `data` holds one entry per menu item, each carrying the people who chose it (`employees`) and, so the results table can show who has not voted yet, `pending_Employees` with its odd capital E.  The voting popup renders `data.slice(0, -1)`, so the list ends with a sentinel it can drop; the results table maps the whole list, which is why that trailing entry shows there as a blank row. |
| `POST` | `/response-party` | Casts a vote. Body: `{party_id, item_id}`. |
| `POST` | `/close-party` | Closes voting and freezes the result. |
| `GET` | `/show-employee_list` | The employee list the party dialog renders. |

## Inventory

| Method | Path | What it does |
|---|---|---|
| `DELETE POST` | `/assets` | Create an asset, or retire one by id from the body.  Assigning on create keeps `status` in step, so an asset is never both "in stock" and held by someone. |
| `GET` | `/assets/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/assets/{pk}` | One asset — GET, PUT or DELETE. |
| `POST` | `/assign-asset` | Hands an asset to an employee. Body: `{id, employee_id}`. |
| `DELETE POST` | `/model` | POST creates an asset model; DELETE removes one by `{id}`. |
| `GET` | `/model/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/model/{pk}` | One asset model. |
| `DELETE POST` | `/brand` | POST creates a brand; DELETE removes one by `{id}`. |
| `GET` | `/brand/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/brand/{pk}` | One brand. |
| `DELETE POST` | `/item` | POST creates an item type; DELETE removes one by `{id}`. |
| `GET` | `/item/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/item/{pk}` | One item type. |
| `DELETE POST` | `/supplier` | POST creates a supplier; DELETE removes one by `{id}`. |
| `GET` | `/supplier/` | List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.  `search_fields` is a list of ORM lookups OR-ed together for `q`. `sort_fields` whitelists what `order_by` may name; anything else falls back to `default_ordering`, so a stray value from the UI cannot 500 the request. |
| `DELETE GET PUT` | `/supplier/{pk}` | One supplier. |
| `GET` | `/release/latest` | The newest release this viewer has not dismissed.  `App.js` only opens the modal when both `status` and `release` are truthy, so returning no release simply keeps it closed. |
| `POST` | `/release/{pk}/seen` | Marks the release-notes popup as seen by the caller. |

## Audit Log

| Method | Path | What it does |
|---|---|---|
| `DELETE GET` | `/user-logs/` | The audit trail. Rows come back under `all_activities` as well as `rows`. |
