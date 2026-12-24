"""The tool loop.

OpenAI's **Responses API**, not Chat Completions: on these models Chat
Completions rejects function tools outright with "function tools conflict with
the default 'reasoning_effort'". Responses-API tools are also flat — name and
parameters at the top level, not nested under `function`.
"""
import inspect
import json
import time

from django.conf import settings

from .prompt import build_system_prompt, looks_sensitive

# A runaway loop is the expensive failure mode, so it is capped rather than
# trusted to terminate.
MAX_ITERATIONS = 6

# Python annotation -> JSON Schema. Deliberately small: the tools take dates,
# names and counts, nothing structured.
_JSON_TYPES = {str: "string", int: "integer", float: "number", bool: "boolean"}


def _schema_for(fn):
    """Derive a tool schema from the function's signature and docstring."""
    properties, required = {}, []
    for name, param in inspect.signature(fn).parameters.items():
        hint = param.annotation if param.annotation is not inspect._empty else str
        properties[name] = {"type": _JSON_TYPES.get(hint, "string")}
        if param.default is inspect._empty:
            required.append(name)
        else:
            # Optional arguments must still be declared nullable, because
            # `strict` demands every property appear in `required`.
            properties[name] = {"type": [properties[name]["type"], "null"]}
    return {
        "type": "function",
        "name": fn.__name__,
        "description": (inspect.getdoc(fn) or fn.__name__).strip(),
        "parameters": {
            "type": "object",
            "properties": properties,
            # strict mode wants every key listed; optionality is carried by
            # the nullable types above.
            "required": list(properties),
            "additionalProperties": False,
        },
        "strict": True,
    }


def _client():
    from openai import OpenAI

    return OpenAI(api_key=settings.OPENAI_API_KEY)



# What each tool is called while it runs, and once it has. Shown to the
# employee, so they are verbs about their own work, not function names.
TOOL_LABELS = {
    "get_leave_balance":          ("Checking your leave balance", "Checked your leave balance"),
    "get_holidays":               ("Checking the holiday calendar", "Checked the holiday calendar"),
    "count_working_days":         ("Counting the working days", "Counted the working days"),
    "get_my_attendance":          ("Looking up your attendance", "Looked up your attendance"),
    "get_my_profile":             ("Reading your profile", "Read your profile"),
    "get_my_projects":            ("Looking up your projects", "Looked up your projects"),
    "get_my_tasks":               ("Looking up your tasks", "Looked up your tasks"),
    "apply_leave":                ("Submitting your leave request", "Submitted your leave request"),
    "punch":                      ("Checking your punch status", "Checked your punch status"),
    "create_handoff":             ("Passing this to a person in HR", "Passed this to a person in HR"),
    "log_policy_gap":             ("Noting this for HR", "Noted this for HR"),
    "list_my_documents":          ("Checking what's already on file", "Checked what's already on file"),
    "file_document":              ("Filing your document", "Filed your document"),
    "log_timesheet_entry":        ("Writing it on your timesheet", "Wrote it on your timesheet"),
    "get_my_timesheet":           ("Reading your timesheet", "Read your timesheet"),
    "list_my_salary_slips":       ("Checking your salary slips", "Checked your salary slips"),
    "list_pending_leave_requests": ("Finding pending requests", "Found the pending requests"),
    "query_leave_requests":       ("Searching leave requests", "Searched leave requests"),
}


def _label(name, done=False):
    running, finished = TOOL_LABELS.get(
        name, (f"Running {name}", f"Ran {name}"))
    return finished if done else running


def run(messages, tools, today, employee_name=None):
    """Drive the conversation to a final answer.

    `tools` is the dict from `build_tools(request)` — already bound to one
    employee. Returns (reply, citations, actions, tool_log).
    """
    final = {}
    for event in run_events(messages, tools, today, employee_name):
        if event["type"] == "done":
            final = event
    return (final.get("reply", ""), final.get("citations", []),
            final.get("actions", []), final.get("tool_log", []))


def run_events(messages, tools, today, employee_name=None):
    """The same loop, yielding what it is doing as it does it.

    The steps shown to the employee are the tool calls the model actually
    asked for, never a guess at what it might do. That ordering matters: a
    plan announced before the work and then abandoned reads as a bug, so
    nothing appears until the model has committed to it.
    """
    client = _client()
    schemas = [_schema_for(fn) for fn in tools.values()]

    conversation = list(messages)
    actions, tool_log = [], []

    last_user = next((m["content"] for m in reversed(messages)
                      if m.get("role") == "user"), "")
    system = build_system_prompt(today, employee_name)
    if looks_sensitive(last_user):
        # The backstop behind rule 3: steer hard even if the model would not
        # have classified this itself.
        system += (
            "\n\nIMPORTANT: this message looks personal or sensitive. Do not "
            "answer it yourself. Call `create_handoff` and tell the employee "
            "a person will follow up."
        )

    for _ in range(MAX_ITERATIONS):
        response = client.responses.create(
            model=settings.ASSISTANT_MODEL,
            instructions=system,
            input=conversation,
            tools=schemas,
            reasoning={"effort": "low"},
        )

        calls = [item for item in response.output
                 if getattr(item, "type", "") == "function_call"]
        if not calls:
            yield {"type": "done", "reply": response.output_text,
                   "citations": _citations(response.output_text),
                   "actions": actions, "tool_log": tool_log}
            return

        # The model has committed to these, so they can be shown as a plan.
        yield {"type": "plan", "steps": [
            {"index": offset + len(tool_log), "name": call.name,
             "label": _label(call.name), "state": "pending"}
            for offset, call in enumerate(calls)]}

        # Every item the model produced has to go back, not just the calls:
        # a `function_call` is rejected on the next turn unless the
        # `reasoning` item that preceded it is sent with it.
        conversation.extend(response.output)
        outputs = []

        for call in calls:
            step = len(tool_log)
            yield {"type": "step", "index": step, "state": "running",
                   "label": _label(call.name)}
            fn = tools.get(call.name)
            started = time.time()
            if fn is None:
                # The model asked for a tool it was not given — usually an HR
                # tool this employee cannot use. Tell it so, plainly.
                result = {"error": f"{call.name} is not available to you."}
            else:
                try:
                    result = fn(**json.loads(call.arguments or "{}"))
                except Exception as exc:                      # noqa: BLE001
                    result = {"error": f"{type(exc).__name__}: {exc}"}

            ok = "error" not in (result if isinstance(result, dict) else {})
            tool_log.append({
                "name": call.name,
                "arguments": call.arguments,
                "ms": int((time.time() - started) * 1000),
                "ok": ok,
            })
            yield {"type": "step", "index": step,
                   "state": "done" if ok else "failed",
                   "label": _label(call.name, done=ok)}
            if isinstance(result, dict) and result.get("action"):
                actions.append(result["action"])

            outputs.append({
                "type": "function_call_output",
                "call_id": call.call_id,
                "output": json.dumps(result, default=str),
            })

        conversation.extend(outputs)

    yield {"type": "done",
           "reply": ("I could not finish that — it took too many steps. "
                     "Try asking for one thing at a time."),
           "citations": [], "actions": actions, "tool_log": tool_log}


def _citations(text):
    """Pull `Leave Policy §4.2`-style references out of the answer."""
    import re

    # `§4.2` and `§§2.1–2.2` both occur; the double form cites a range, so
    # take the sections either side of the dash.
    text = (text or "").replace("§§", "§")
    found = re.findall(r"([A-Z][A-Za-z ]+?)\s*§\s*(\d+(?:\.\d+)*)", text)
    seen, out = set(), []
    for label, section in found:
        ref = f"{label.strip()} §{section}"
        if ref not in seen:
            seen.add(ref)
            out.append(ref)
    return out
