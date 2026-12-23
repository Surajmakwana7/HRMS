"""Fills the Activity screen: one log row for every change that succeeded."""

import json
import re

VERBS = {"POST": "create", "PUT": "update", "PATCH": "update", "DELETE": "delete"}
# Posts that only read, run on a timer, or concern a password.
SKIP = re.compile(r"^(refresh-token|getuser|check-token|forgot-password|reset-password"
                  r"|punch-analysis|employee-punch-detail|monthly-attendance-report"
                  r"|(all-)?employee-attendance-data|assistant|user-logs|read-"
                  r"|mark-as-read|release|employee-push|.*credential)")


class ActivityLogMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        path = request.path.removeprefix("/api/")
        if (request.method in VERBS and path != request.path
                and response.status_code < 300 and not SKIP.match(path)):
            self._record(request, response, path)
        return response

    def _record(self, request, response, path):
        from workspace.models import ActionLog

        try:
            body = json.loads(response.content)
        except (AttributeError, ValueError):
            body = {}
        # A refused action answers 200 with `status: false`.
        if not isinstance(body, dict) or body.get("status") is False:
            return
        parts = [p for p in path.split("/") if p]
        login = parts == ["login"]
        # DRF authenticates inside the view and copies the user back here.
        user = getattr(request, "user", None)
        employee_id = (body.get("user") or {}).get("employee_id") if login else \
            getattr(getattr(user, "employee", None), "id", None)
        ActionLog.objects.create(
            employee_id=employee_id,
            action="login" if login else VERBS[request.method],
            entity="session" if login else parts[0].replace("-", " ").replace("_", " ")[:80],
            entity_id=next((p for p in parts[1:] if p.isdigit()), ""),
            # The message people saw; never the request body, which may be private.
            detail=str(body.get("message") or ""),
            ip_address=request.META.get("REMOTE_ADDR") or None)
