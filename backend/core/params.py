"""Turning request values into ids without a 500.

`Model.objects.filter(pk=value)` raises when `value` is a list or a word, and
DRF turns that into an HTML stack trace. The client sends ids both ways --
`{"id": 7}` from one screen, `{"id": [7]}` from another -- so the coercion
has to accept both and refuse everything else quietly.
"""


def as_id(value):
    """One integer id, or None if the value is not usable as one."""
    if isinstance(value, (list, tuple)):
        value = value[0] if len(value) == 1 else None
    if isinstance(value, bool) or value is None:
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def as_ids(value):
    """A list of integer ids, dropping anything that is not one."""
    if value is None:
        return []
    if not isinstance(value, (list, tuple, set)):
        value = [value]
    out = []
    for item in value:
        parsed = as_id(item)
        if parsed is not None and parsed not in out:
            out.append(parsed)
    return out
