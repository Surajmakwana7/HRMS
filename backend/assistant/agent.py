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


def run(messages, tools, today, employee_name=None):
    """Drive the conversation to a final answer.

    `tools` is the dict from `build_tools(request)` — already bound to one
    employee. Returns (reply, citations, actions, tool_log).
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
            return response.output_text, _citations(response.output_text), actions, tool_log

        # Every item the model produced has to go back, not just the calls:
        # a `function_call` is rejected on the next turn unless the
        # `reasoning` item that preceded it is sent with it.
        conversation.extend(response.output)
        outputs = []

        for call in calls:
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

            tool_log.append({
                "name": call.name,
                "arguments": call.arguments,
                "ms": int((time.time() - started) * 1000),
                "ok": "error" not in (result if isinstance(result, dict) else {}),
            })
            if isinstance(result, dict) and result.get("action"):
                actions.append(result["action"])

            outputs.append({
                "type": "function_call_output",
                "call_id": call.call_id,
                "output": json.dumps(result, default=str),
            })

        conversation.extend(outputs)

    return ("I could not finish that — it took too many steps. "
            "Try asking for one thing at a time."), [], actions, tool_log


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
