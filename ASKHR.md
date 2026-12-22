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

**Knowledge lives in the system prompt, not a vector store.** Five policy
files in `backend/assistant/policies/`, concatenated. The corpus is ~19k
characters; embedding it would add a dependency and a failure mode to solve a
problem we do not have. Revisit past ~50 pages, not before.

**Identity is server-side and non-negotiable.** `build_tools(request)`
resolves the employee once and closes over it. **No tool takes an employee
id** — there is no argument the model could get wrong, and a test asserts it
by inspecting every signature. HR-only tools are absent from the toolset
rather than present-and-refusing.

**Writes are safe by construction, not by instruction.** `apply_leave`
creates in `request` status, so HR approval *is* the confirmation. `punch`
has no approval behind it, so it takes two turns — and the second is checked
against the employee's own words, because the model is the untrusted part.

## Running it

`OPENAIKEY` in `backend/.env`. Model is `ASSISTANT_MODEL`, default
`gpt-6.1-terra`.

```bash
../.venv/bin/python -I tests/smoke_assistant.py   # 65 checks, no API calls
../.venv/bin/python -I tests/eval_askhr.py        # 20 golden questions, live
```

The eval costs money and the score can move; it passes at ≥18/20 and has been
sitting at 20/20.

## Voice

Browser Web Speech API, no backend involvement and no audio leaving the
machine. Mic button dictates, speaker toggle reads replies aloud. Chrome and
Edge only — Firefox has no `SpeechRecognition`, and the widget hides the mic
rather than offering a button that cannot work.

## What is deliberately not here

No `punch` without confirmation. No pgvector. No separate classifier model —
a keyword backstop behind the prompt covers a model miss on sensitive topics.
No payroll, no multilingual, no Slack. English only.

## Known limits

- Answers depend on the policy files being true. They were written against
  the code (accrual, financial year, half-day values, sandwich rule) so they
  do not contradict it, but they are invented content for a demo.
- `get_leave_balance` calls `recompute`, which writes `LeaveMonthBalance`
  rows — the same thing the Balance screen does. Idempotent, but it is a
  write behind a read tool.
- The tool loop is capped at 6 iterations; a genuinely multi-step request can
  hit the cap and say so rather than carry on.
