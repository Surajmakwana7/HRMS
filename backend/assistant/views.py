"""`POST /api/assistant/chat` — the one endpoint the widget talks to.

Flat body in, flat body out, like every other endpoint here. The employee is
resolved from the token; the browser never says who it is.
"""
import time
import uuid
from datetime import date

from rest_framework.decorators import api_view

from core.envelope import fail, ok
from core.permissions import employee_of

from .models import AssistantMessage
from .agent import run
from .tools import build_tools

MAX_TURNS = 20          # how much history we carry back to the model
MAX_CHARS = 4000        # a single message longer than this is a paste, not a question


@api_view(["POST"])
def chat(request):
    employee = employee_of(request)
    if employee is None:
        return fail("Only an employee can use AskHR.", 403)

    raw = request.data.get("messages") or []
    if not isinstance(raw, list) or not raw:
        return fail("Ask me something first.")

    messages = []
    for item in raw[-MAX_TURNS:]:
        role = (item or {}).get("role")
        content = str((item or {}).get("content") or "")[:MAX_CHARS]
        if role in ("user", "assistant") and content.strip():
            messages.append({"role": role, "content": content})
    if not messages or messages[-1]["role"] != "user":
        return fail("Ask me something first.")

    conversation_id = str(request.data.get("conversation_id") or uuid.uuid4())
    question = messages[-1]["content"]

    AssistantMessage.objects.create(
        conversation_id=conversation_id, employee=employee,
        role="user", content=question)

    started = time.time()
    try:
        reply, citations, actions, tool_log = run(
            messages=messages,
            # The punch tool checks this to be sure the employee, not the
            # model, is the one confirming.
            tools=build_tools(request, last_user_message=question),
            today=date.today(),
            employee_name=employee.display_name or employee.full_name,
        )
    except Exception as exc:                                  # noqa: BLE001
        # The model being unreachable should read as a hiccup, not a crash.
        AssistantMessage.objects.create(
            conversation_id=conversation_id, employee=employee,
            role="error", content=f"{type(exc).__name__}: {exc}",
            latency_ms=int((time.time() - started) * 1000))
        return fail("AskHR is unavailable at the moment. Please try again.", 200)

    latency = int((time.time() - started) * 1000)
    AssistantMessage.objects.create(
        conversation_id=conversation_id, employee=employee,
        role="assistant", content=reply, tool_calls=tool_log,
        latency_ms=latency)

    return ok({
        "reply": reply,
        "citations": citations,
        "actions": actions,
        # What it actually did, not what it says it did. The eval grades on
        # this, and it is the only way to tell a real handoff from a model
        # that merely claims to have made one.
        "tools_used": [call["name"] for call in tool_log],
        "conversation_id": conversation_id,
        "latency_ms": latency,
    })
