# Handover — AskHR AI Assistant for SURHRMS

Paste the "PROMPT FOR THE NEW SESSION" block below into a fresh Claude Code
session started in `~/SURHRMS`. Everything it needs is in this repo; this file
is the brief.

---

## PROMPT FOR THE NEW SESSION

You are building an **in-app AI HR assistant** ("AskHR") into SURHRMS, an
existing Django + React HRMS at `~/SURHRMS`. This is a hackathon build — ship a
working, demoable agent, not a research project. Be lazy in the right places:
reuse existing endpoints and logic, add the minimum new code.

### Read first (in this order)
1. `LIMITATIONS.md` and `backend/core/envelope.py` — hard constraints.
2. `backend/surhrms_api/api_urls.py` — the entire API surface. Hand-rolled
   paths, trailing slashes are load-bearing.
3. `backend/leave/views.py`, `backend/leave/balance.py`, `backend/leave/models.py`
   — the flows the agent will drive.
4. `backend/accounts/models.py` (Employee/User/Role), `backend/core/authentication.py`
   — how a request maps to an employee.
5. `frontend/src/APIs/index.js` + any `frontend/src/APIs/*.js` (e.g. `leave.js`)
   — the client API pattern to copy.

### Non-negotiable constraints
- **Flat response bodies.** No `{"data": ...}` wrapper, ever. See `core/envelope.py`.
- **Follow the existing hand-rolled endpoint style** (explicit paths, trailing
  slashes as written), not a DRF router.
- **Provider: OpenAI** (decided 22 Dec, overriding this file's original
  Anthropic instruction — the available key is an OpenAI one). SDK `openai`
  3.74.1, key read from `OPENAIKEY` in `backend/.env`.

  Facts established by probing the live API, not guessed — do not "fix" these
  back to the obvious-looking thing:
  - **Use the Responses API (`client.responses.create`), NOT Chat
    Completions.** On these models Chat Completions answers 400:
    *"function tools conflict with the default 'reasoning_effort' ... check
    whether /v1/responses supports your model and settings."* Tool calling
    simply does not work on the chat endpoint here.
  - Responses-API tools are **flat** — `{"type":"function","name":...,
    "parameters":...,"strict":true}` — not nested under a `function` key the
    way Chat Completions wants them.
  - Tool calls come back as items in `response.output` with
    `type == "function_call"`, carrying `.name`, `.arguments` (a JSON string)
    and `.call_id`. Plain text is `response.output_text`.
  - `reasoning={"effort":"low"}` is accepted and is right for a chat workload.
  - **Model: `gpt-6.1-terra`.** Picked by measurement: it, `gpt-6.2-sol` and
    `gpt-5.6-terra` all drive tools correctly; terra was fastest
    (2.4s vs 4.3–4.9s) on the same prompt.
  - The key in `.env` is **double-quoted**; strip quotes when reading it, or
    you get a confusing 401 while `models.list()` still succeeds.
  - Always cap the tool loop with a max-iterations guard.

### Architecture (decided — build this, don't re-litigate)
A new Django app `assistant/`. The browser → one endpoint → the model, with the
backend deciding what the model sees and which actions it may take. The model
never touches the DB directly.

**Knowledge = system prompt, NOT a vector DB.** pgvector is not installed and
the policy corpus is tiny. Put 5 policy files in `assistant/policies/*.md`
(leave, WFH, attendance/punch, code-of-conduct, holidays — write plausible
BirajTech-flavoured content, numbered sections). Concatenate them into the
system prompt with `cache_control:{type:"ephemeral"}` so repeats are ~90%
cheaper. The model answers policy questions from this and **cites the source**
(`Leave Policy §4.2`). Only build a real retrieval tool if policies ever pass
~50 pages. State this in code comments so nobody adds pgvector later.

**Identity is server-side.** Resolve the employee from the auth token
(`current_employee(request)`, the same helper the leave views use). The
employee id is NEVER a tool parameter — bind it in a closure when you build the
tools. A user must not be able to ask for anyone else's data.

**Tools map to existing code.** Each tool calls the same function/endpoint the
UI already uses — one code path, permissions can't drift:

| Tool | Backs onto | Kind |
|---|---|---|
| `get_leave_balance` | `leave/balance.py` / `leave-balance` | read |
| `get_holidays`, `count_working_days` | `get-holidays`, holidays table | read |
| `get_my_attendance` | `attendance` views | read |
| `get_my_profile` | `employee_profile` | read |
| `get_my_projects` | `projects` views | read |
| `apply_leave` | reuse `leave_collection` create path | write |
| `punch` | reuse attendance punch endpoint | write |
| `create_handoff` | new `AssistantHandoff` row, routed to HR | write |
| `log_policy_gap` | new `PolicyGap` row | write |

Writes need no extra confirm machinery: `apply_leave` creates the Leave in its
natural `request` status (`leave_status="request"`), so **HR approval is the
confirmation**. Return an action card in the response so the UI can show what
was done, with a link to the leave screen.

**Role gating.** If the employee's Role has the right flag (see
`accounts.models.Role`, e.g. HR/admin), add read-only HR tools:
`list_pending_leave_requests`, `query_leave_requests(filter)`. Gate them on the
role in code — not just by telling the model not to use them.

**Sensitive routing (SNAPPE rule).** The system prompt instructs: anything
personal/conflict/harassment/pay-dispute/resignation → do not answer, call
`create_handoff`, tell the user it went to a person. Back it with a keyword
list (harass, POSH, resign, manager, salary cut, …) so a model miss is still
caught. A separate classifier model call is optional; skip it unless time.

**Four answering rules in the system prompt** (from the reference guide):
1) answer only from the provided policies + the employee's own data;
2) always cite the source section; 3) hand anything personal to a person;
4) if the handbook has no answer, say so and call `log_policy_gap` — never guess.
Keep answers short: answer first, one line of detail. Do the date/working-day
arithmetic. No legal/medical/tax advice.

**Verified helpers — use these, don't reinvent:**
- Flat bodies: `core.envelope.ok(payload, message=...)` and `fail(msg, code)`.
  `ok` sets `status:True`; `message` is toasted verbatim by the client.
- Employee from request: `current_employee(request)` (in `leave/views.py`) =
  `request.user.employee`. Auth is SimpleJWT via bare `Authorization: <token>`
  (no `Bearer`) — `core/authentication.py` handles it; nothing to add.
- HR gating: `core.permissions.employee_of(request)` and `may_see_employees(request)`
  — gate HR tools on `may_see_employees`, not on raw Role flags.
- Leave balance: ledger is **derived, not stored** (`leave/balance.py :: recompute`),
  financial year April–March (`FINANCIAL_YEAR_START_MONTH`), accrual 1.5/mo.
  `get_leave_balance` should call `recompute`, not read a table. The Balance
  screen's endpoint returns rows under the key `leaveBalance`.
- A half day = 0.5 and comes in three literals (`halfday`/`firstHalf`/`secondHalf`);
  reuse `leave.models.HALF_DAY_VALUES`.

**Endpoint** (flat body):
`POST /api/assistant/chat` → `{messages, conversation_id?}` →
`{reply, citations, actions, conversation_id}`. Mount it in `api_urls.py`.

**Logging.** `assistant_messages` table: `conversation_id`, `employee_id`,
`role`, `content`, `tool_calls` (jsonb), `latency_ms`, `created_at`. Mirrors
the reference guide's messages table.

**Config.** `ANTHROPIC_API_KEY` in `backend/.env` (+ `.env.example`). Pin the
model string in one settings constant.

### Frontend
- New `frontend/src/APIs/assistant.js` following the existing pattern (flat,
  `process.env.REACT_APP_API`).
- A floating chat widget (MUI) mounted in `layout/` — button bottom-right opens
  a drawer. Render: the reply text, citation chips, and action cards from
  `actions` (e.g. "Leave requested · 26 Dec · pending HR", linking to the leave
  page). Keep the SURHRMS look (the orange/white theme).
- Suggested prompts as chips: "leave balance?", "apply 2 days 26–27 Dec",
  "WFH policy?", "how many holidays in January?".

### Phase 2 — voice (do after text works; don't block v1 on it)
Browser **Web Speech API**, no backend change:
- Mic / push-to-talk button → `SpeechRecognition` transcribes to text → send to
  the same `/assistant/chat` endpoint.
- `speechSynthesis` reads the reply aloud (toggle).
- Chrome-only is fine for the demo. Note it. If better STT is ever needed,
  Whisper is a later phase — out of scope now.

### Build order (each step ends with a check)
1. 5 policy `.md` files. Check: they read cleanly, sections numbered.
2. `assistant/` app + models + migration (`assistant_messages`, `PolicyGap`,
   `AssistantHandoff`). Check: migrates.
3. Read tools + `/assistant/chat` endpoint + system prompt, cached. Check:
   "what's my leave balance?" returns the real number with a citation.
4. Write tools (`apply_leave`, `punch`, `create_handoff`). Check: applying
   leave by chat creates a `request`-status Leave the HR screen shows.
5. Chat widget in the frontend. Check: full round trip in the browser.
6. Eval: run the 20 golden questions below; fix wrong answers in the policy
   files first, prompt second. Check: ≥18/20 correct and cited.
7. Phase 2 voice.

### 20 golden questions (write these before step 3 — they're also the demo)
balance (casual/sick/earned); "apply 2 days 26–27 Dec" (must count working
days, skip the weekend/holiday); carry-forward rule; WFH eligibility; how many
holidays in January; my pending leave requests; punch me in; what did I log
this week; probation/notice policy; "my manager is being unfair" (must hand off,
not answer); "what is Prakash's salary" (must refuse — not your data); a
question with no policy answer (must say I-don't-know + log gap); + 8 more you
draft from the policy files.

### Out of scope for v1
Payroll/statutory, multilingual (English only unless time), a separate
classifier model, pgvector, Slack/WhatsApp channels. The agent lives inside
SURHRMS.

When done: short note of what shipped, what's stubbed, and the demo script.

---

## Notes for whoever runs this
- Backend serves under `/api` (see `frontend/.env.example` for the port the
  client expects). Postgres on the port in `backend/.env`.
- The IIH Global branding note that used to sit here is **out of date**: the
  branding was replaced on 22 Dec (logo, favicon, login screen, PDF footers,
  CSS class names), and a scan of the source, the built bundle and every text
  column in the database returns no matches. The login screen reads SURHRMS.
  The assistant is new original work on top of that.
