"""Shared view helpers.

`ListMixin` reproduces the list contract the client assumes everywhere:
`?q=` free-text search, `?order_by=&sort_by=` sorting, `?page=&limit=`
paging, and a `{rows, count}` body.
"""

from rest_framework.generics import ListAPIView

from .envelope import RowsPagination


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

        order_by = self.request.query_params.get("order_by")
        if order_by not in self.sort_fields:
            order_by = None
        if order_by:
            descending = (self.request.query_params.get("sort_by") or "").lower() == "desc"
            queryset = queryset.order_by(f"{'-' if descending else ''}{order_by}")
        elif self.default_ordering:
            queryset = queryset.order_by(self.default_ordering)
        return queryset
