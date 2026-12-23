"""A CRUD trio for the many list/create/update/delete entities in this API.

Roughly forty of the client's entities (brands, items, suppliers, addresses,
nominees, labels, …) differ only in model, serializer and the key their
single-object responses use. Writing each by hand would be forty chances to
get the envelope subtly wrong, so the shape lives here once.

Anything with real behaviour — leave, punches, tasks — is written out longhand
instead.
"""

from django.db.models import Q
from rest_framework.decorators import api_view

from .envelope import fail, ok
from .views import SearchSortListView


def ids_from(request, key="id"):
    """Row ids from the body: the tables send a list, single deletes a bare id."""
    raw = request.data.get(key)
    raw = raw if isinstance(raw, (list, tuple)) else [raw]
    return [int(i) for i in raw if str(i).strip().isdigit()]


def list_view(model, serializer, *, search=(), sort=(), ordering="-createdAt",
              base_filter=None, filters=()):
    """Build a `{rows, count}` list view.

    `filters` names query params that map straight onto equal-match ORM
    lookups, e.g. "employee_id". Use a dict when they differ: param name to
    either a lookup or a function returning a `Q` for the value.
    """

    class _List(SearchSortListView):
        serializer_class = serializer
        search_fields = list(search)
        sort_fields = list(sort)
        default_ordering = ordering

        def get_queryset(self):
            queryset = model.objects.all()
            if base_filter:
                queryset = queryset.filter(**base_filter)
            lookups = filters if isinstance(filters, dict) else {name: name for name in filters}
            for param, lookup in lookups.items():
                value = self.request.query_params.get(param)
                if value not in (None, ""):
                    condition = lookup(value) if callable(lookup) else Q(**{lookup: value})
                    queryset = queryset.filter(condition)
            return queryset

    _List.__name__ = f"{model.__name__}ListView"
    return _List.as_view()


def collection_view(model, serializer, key, *, label=None, soft_delete_field="is_deleted"):
    """POST creates, DELETE removes by an id taken from the body.

    Several of the client's modules delete through the collection path with
    the id in the payload rather than the URL, so both verbs share one view.
    """
    noun = label or model.__name__.lower()

    @api_view(["POST", "DELETE"])
    def _collection(request):
        from .permissions import employee_of, may_see_employees

        if request.method == "DELETE":
            # The tables delete a checkbox selection, so the id arrives as a
            # list even when only one row is ticked.
            raw = request.data.get("id")
            ids = raw if isinstance(raw, (list, tuple)) else [raw]
            ids = [i for i in ids if str(i).strip().isdigit()]
            if not ids:
                return fail(f"{noun.capitalize()} not found.", 404)

            instances = list(model.objects.filter(pk__in=ids))
            if not instances:
                return fail(f"{noun.capitalize()} not found.", 404)

            viewer = employee_of(request)
            if not may_see_employees(request) and hasattr(model, "employee"):
                if viewer is None or any(i.employee_id != viewer.id for i in instances):
                    return fail("You may only change your own details.", 403)

            for instance in instances:
                _soft_delete(instance, soft_delete_field)
            # The list splices the row out with `deleted_id` rather than
            # refetching, so it has to come back in the same shape it was sent.
            deleted = [i.pk for i in instances]
            return ok({"deleted_id": deleted if isinstance(raw, (list, tuple)) else deleted[0]},
                      message=f"{noun.capitalize()} deleted successfully.")

        data = request.data
        # Creating a record for somebody else is only ever an admin screen.
        # Without people access the body's `employee_id` is ignored and the
        # row is filed against the viewer, so it cannot be planted on a
        # colleague.
        if "employee_id" in data and hasattr(model, "employee"):
            viewer = employee_of(request)
            if viewer is not None and not may_see_employees(request) \
                    and str(data.get("employee_id")) != str(viewer.id):
                data = {**data, "employee_id": viewer.id}

        payload = serializer(data=data)
        payload.is_valid(raise_exception=True)
        payload.save()
        return ok({key: payload.data}, message=f"{noun.capitalize()} added successfully.")

    _collection.__name__ = f"{model.__name__}Collection"
    return _collection


def detail_view(model, serializer, key, *, label=None, soft_delete_field="is_deleted"):
    """GET one, PUT to update, DELETE to remove."""
    noun = label or model.__name__.lower()

    @api_view(["GET", "PUT", "DELETE"])
    def _detail(request, pk):
        instance = model.objects.filter(pk=pk).first()
        if instance is None:
            return fail(f"{noun.capitalize()} not found.", 404)

        if request.method == "GET":
            return ok({key: serializer(instance).data})
        if request.method == "DELETE":
            _soft_delete(instance, soft_delete_field)
            return ok(message=f"{noun.capitalize()} deleted successfully.")

        # Ownership is never changed through these screens, and letting it
        # through would let someone move their own record onto a colleague.
        data = {k: v for k, v in request.data.items() if k != "employee_id"}
        payload = serializer(instance, data=data, partial=True)
        payload.is_valid(raise_exception=True)
        payload.save()
        return ok({key: payload.data}, message=f"{noun.capitalize()} updated successfully.")

    _detail.__name__ = f"{model.__name__}Detail"
    return _detail


def _soft_delete(instance, field):
    """Flag the row rather than dropping it, when the model supports it.

    These records are referenced by history elsewhere (an asset that was
    assigned, a label that was on a task), so a hard delete would orphan it.
    """
    if field and hasattr(instance, field):
        setattr(instance, field, True)
        instance.save(update_fields=[field, "updatedAt"])
    elif hasattr(instance, "is_active"):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updatedAt"])
    else:
        instance.delete()


def employee_scoped_view(model, serializer, key, *, list_key=None,
                         soft_delete_field="is_deleted"):
    """`/{resource}/{id}` — the id means different things per verb.

    GET treats it as the **employee** and returns that person's records;
    PUT and DELETE treat it as the record itself. That is how the profile
    tabs use these paths, so the dispatch lives here rather than in the URL
    map.

    `list_key` is an extra name the payload is published under, because some
    screens read `data.document` or `data.bank_details` rather than `rows`.

    Access is scoped: these rows hold bank accounts, ID documents and home
    addresses, so without people access you only ever see your own.
    """
    noun = model.__name__.lower()

    def _body(request, pk):
        from .permissions import employee_of, may_see_employees

        if request.method == "GET":
            raw = str(pk).strip()
            if not raw.isdigit():
                # These pages fire twice: once with the real employee id and
                # once, before `getUserData` resolves, with the literal
                # "undefined". An empty 200 would land last and wipe the rows
                # already loaded, so this has to fail — the redux layer keeps
                # the previous data on an error.
                return fail("No employee was given.", 400)

            employee_id = int(raw)
            viewer = employee_of(request)
            if not may_see_employees(request):
                if viewer is None or viewer.id != employee_id:
                    return fail("You may only view your own details.", 403)

            queryset = model.objects.filter(employee_id=employee_id)
            if soft_delete_field and hasattr(model, soft_delete_field):
                queryset = queryset.filter(**{soft_delete_field: False})
            rows = serializer(queryset, many=True).data
            payload = {"rows": rows, "count": len(rows)}
            if list_key:
                payload[list_key] = rows
            return ok(payload)

        instance = model.objects.filter(pk=pk).first()
        if instance is None:
            return fail(f"{noun.capitalize()} not found.", 404)

        viewer = employee_of(request)
        if not may_see_employees(request):
            if viewer is None or instance.employee_id != viewer.id:
                return fail("You may only change your own details.", 403)

        if request.method == "DELETE":
            _soft_delete(instance, soft_delete_field)
            return ok(message=f"{noun.capitalize()} deleted successfully.")

        # Ownership is never changed through these screens, and letting it
        # through would let someone move their own record onto a colleague.
        data = {k: v for k, v in request.data.items() if k != "employee_id"}
        payload = serializer(instance, data=data, partial=True)
        payload.is_valid(raise_exception=True)
        payload.save()
        return ok({key: payload.data}, message=f"{noun.capitalize()} updated successfully.")

    _view = api_view(["GET", "PUT", "DELETE"])(_body)
    _view.__name__ = f"{model.__name__}EmployeeScoped"
    # The undecorated body, so a wrapping view can delegate to it without
    # putting a DRF request through a second @api_view (which would re-run
    # parsing and drop the authenticated user).
    _view.inner = _body
    return _view
