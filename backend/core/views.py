"""Shared view helpers.

`ListMixin` reproduces the list contract the client assumes everywhere:
`?q=` free-text search, `?order_by=&sort_by=` sorting, `?page=&limit=`
paging, and a `{rows, count}` body.
"""

from datetime import datetime

from rest_framework.generics import ListAPIView

from .envelope import RowsPagination


def parse_client_date(value):
    """The date pickers send `DD-MM-YY`; other screens send ISO. None if neither."""
    text = str(value or "").strip()
    for fmt, length in (("%d-%m-%y", 8), ("%d-%m-%Y", 10), ("%Y-%m-%d", None)):
        try:
            return datetime.strptime(text if length else text[:10], fmt).date()
        except ValueError:
            continue
    return None


def filter_date_range(queryset, params, field):
    """Apply the client's `startDate` / `endDate` to a date (or `__date`) lookup."""
    start = parse_client_date(params.get("startDate"))
    end = parse_client_date(params.get("endDate"))
    if start:
        queryset = queryset.filter(**{f"{field}__gte": start})
    if end:
        queryset = queryset.filter(**{f"{field}__lte": end})
    return queryset


def sort_params(params):
    """`(field, descending)`. Some screens send the two names the wrong way round."""
    field, direction = params.get("order_by") or "", params.get("sort_by") or ""
    if field.lower() in ("asc", "desc"):
        field, direction = direction, field
    return field, direction.lower() == "desc"


class SearchSortListView(ListAPIView):
    """List endpoint honouring `q`, `order_by`, `sort_by`, `page`, `limit`.

    `search_fields` is a list of ORM lookups OR-ed together for `q`.
    `sort_fields` whitelists what `order_by` may name; anything else falls back
    to `default_ordering`, so a stray value from the UI cannot 500 the request.
    """

    pagination_class = RowsPagination
    search_fields: list[str] = []
    sort_fields: list[str] = []
    default_ordering = "-createdAt"

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)

        term = (self.request.query_params.get("q") or "").strip()
        if term and self.search_fields:
            from django.db.models import Q

            condition = Q()
            for field in self.search_fields:
                condition |= Q(**{f"{field}__icontains": term})
            queryset = queryset.filter(condition)

        order_by, descending = sort_params(self.request.query_params)
        if order_by not in self.sort_fields:
            order_by = None
        if order_by:
            queryset = queryset.order_by(f"{'-' if descending else ''}{order_by}")
        elif self.default_ordering:
            queryset = queryset.order_by(self.default_ordering)
        return queryset
