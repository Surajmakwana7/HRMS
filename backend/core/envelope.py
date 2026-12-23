"""Response shaping to match what the HRMS client expects.

`easy-redux-http-call` stores the raw JSON body as `state.data` (see its
`index.tsx`: `data: response`), and the client then reads straight off it:

    LoginData?.data?.token            -> body.token
    userData?.data?.user              -> body.user
    listPath: "data.rows"             -> body.rows
    paginationMiddleware              -> body.rows, body.count
    notificationMiddleWare            -> body.message / body.error.message

So bodies are **flat**. There is no `{"data": ...}` wrapper anywhere — adding
one would push every field one level out of reach. That is why this module
exists at all: DRF's defaults (`results`/`count`, `{"detail": ...}`) do not
match, and neither would a generic envelope.
"""

from rest_framework import status as http_status
from rest_framework.pagination import LimitOffsetPagination
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler


def ok(payload=None, message=None, **extra):
    """Flat success body. `message` is toasted verbatim by the client."""
    body = dict(payload or {})
    body.setdefault("status", True)
    if message:
        body["message"] = message
    body.update(extra)
    return Response(body)


def fail(message, code=http_status.HTTP_400_BAD_REQUEST):
    """A failure the client can show.

    The message goes out twice. Screens that read the raw body — the toast
    middleware, for one — take `error.message`. Screens that read it through
    the redux layer get the whole body wrapped as `state.error`, so for them
    `error.message` resolves to this top-level `message` instead.
    """
    return Response({"status": False, "message": message,
                     "error": {"message": message}}, status=code)


def exception_handler(exc, context):
    """Flatten DRF errors into {"error": {"message": ...}}.

    Field errors are joined into one sentence because the client shows a single
    toast (`response.error.message`) and never inspects per-field detail.
    """
    response = drf_exception_handler(exc, context)
    if response is None:
        return None

    detail = response.data
    if isinstance(detail, dict) and "detail" in detail:
        message = str(detail["detail"])
    elif isinstance(detail, dict):
        parts = []
        for field, errors in detail.items():
            if isinstance(errors, (list, tuple)):
                errors = "; ".join(str(e) for e in errors)
            parts.append(f"{field}: {errors}")
        message = " ".join(parts)
    elif isinstance(detail, (list, tuple)):
        message = "; ".join(str(e) for e in detail)
    else:
        message = str(detail)

    # Same two depths as `fail()` — see its docstring.
    response.data = {"status": False, "message": message,
                     "error": {"message": message}}
    return response


class RowsPagination(LimitOffsetPagination):
    """`?page=<0-based>&limit=<n>` -> `{"rows": [...], "count": n}`.

    The client's `paginationMiddleware` treats `page === 0` as a fresh load and
    concatenates later pages onto the rows it already holds, so page numbering
    must stay 0-based.
    """

    default_limit = 10
    max_limit = 1000
    limit_query_param = "limit"

    def get_offset(self, request):
        try:
            page = int(request.query_params.get("page", 0))
        except (TypeError, ValueError):
            page = 0
        return max(page, 0) * self.get_limit(request)

    def get_paginated_response(self, data):
        return Response({"status": True, "rows": data, "count": self.count})
