# AskHR

An in-app HR assistant inside SURHRMS. Ask it about your leave, attendance or
company policy; it can also apply for leave and punch you in or out. Anything
personal it refuses to answer and routes to a person.

## What it is

```
browser ──► POST /api/assistant/chat ──► tool loop ──► OpenAI Responses API
                                            │
                                            └─► the same guarded code the UI uses
```

The model never touches the database. It asks for tools; the backend decides
whether that tool exists for this employee and runs it through the same view
the screens use.

## The three design decisions

**Knowledge is uploaded, not coded.** Policies live as PolicyDocument rows;
HR uploads a PDF and the assistant knows it. The corpus is passed whole in
the system prompt rather than retrieved — at this size embedding would add a
dependency and a failure mode to solve a problem we do not have. Revisit past
~50 pages, not before. See POLICY_LIBRARY.md.

**Identity is server-side and non-negotiable.** `build_tools(request)`
resolves the employee once and closes over it. **No tool takes an employee
id** — there is no argument the model could get wrong, and a test asserts it
by inspecting every signature. HR-only tools are absent from the toolset
rather than present-and-refusing.

**Writes are safe by construction, not by instruction.** `apply_leave`
creates in `request` status, so HR approval *is* the confirmation. `punch`
has no approval behind it, so it takes two turns — and the second is checked
against the employee's own words, because the model is the untrusted part.
`file_document` calls the same guard the REST API uses rather than restating
the rule, so the assistant can never be the lenient way in.
`log_timesheet_entry` does the same thing through the timesheet endpoint — a
month the screen has locked is locked here too — and deliberately does *not*
ask for confirmation, because a timesheet line is trivially editable
afterwards and a punch is not. `list_my_salary_slips` is read-only and sees
only the signed-in employee's own slips; it returns the months and whether
they were acknowledged, never the file.

## Running it

`OPENAIKEY` in `backend/.env`. Model is `ASSISTANT_MODEL`, default
`gpt-6.1-terra`.

```bash
../.venv/bin/python -I tests/smoke_assistant.py   # 65 checks, no API calls
../.venv/bin/python -I tests/eval_askhr.py        # 20 golden questions, live
```

The eval costs money and the score can move; it passes at ≥18/20 and has been
sitting at 20/20.

## What a task looks like while it runs

The chat endpoint streams. `POST /api/assistant/chat/stream` emits server-sent
events: `plan` once the model has committed to a set of tool calls, `step` as
each starts and finishes, `done` with the reply.

The steps shown are the tool calls the model **actually asked for**, never a
guess at what it might do. That ordering costs a few seconds of "Working out
what to do" at the start and buys a list that is never wrong — a plan
announced before the work and then abandoned reads as a bug.

`POST /api/assistant/chat` still answers in one shot, and is what the tests
and the eval drive.

Finished writes return an action card: what happened, its status, and a
button that names where it goes ("Open Documents", "Check it in My Leaves").
Not "verify here" on every card — a button that always says the same thing
stops being read, and a task with nowhere useful to go gets no button.

## Filing a document by chat

Attach a file, say what it is, and it lands in the Documents screen. The
assistant checks `list_my_documents` first: a filled identity slot is frozen
to the employee and only HR can replace it, so it says what is already there
instead of overwriting. The lock lives in the REST API, not the agent —
otherwise the employee would simply use the Documents screen instead.

## Voice

Browser Web Speech API, no backend involvement and no audio leaving the
machine. Mic button dictates, speaker toggle reads replies aloud. Chrome and
Edge only; Firefox has no `SpeechRecognition`.

Dictation needs a secure page. On plain HTTP from a LAN IP the microphone
APIs are absent — not blocked, absent — so use `http://localhost:3100` on the
server or `./run-https.sh` for everyone else. The button says so rather than
disappearing.

## What is deliberately not here

No `punch` without confirmation. No pgvector. No separate classifier model —
a keyword backstop behind the prompt covers a model miss on sensitive topics.
No payroll, no multilingual, no Slack. English only.

## Known limits

- Answers are only as good as what HR uploaded. The real handbook is silent
  on working hours, notice period and probation length — all deferred to the
  appointment letter — so those questions correctly reach a person.
- `get_leave_balance` calls `recompute`, which writes `LeaveMonthBalance`
  rows — the same thing the Balance screen does. Idempotent, but it is a
  write behind a read tool.
- The tool loop is capped at 6 iterations; a genuinely multi-step request can
  hit the cap and say so rather than carry on.
