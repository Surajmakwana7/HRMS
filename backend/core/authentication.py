"""Bare-token authentication.

`APIs/index.js` sends `Authorization: <token>` with no scheme prefix:

    headers: { "Content-Type": "application/json", Authorization: token }

SimpleJWT's own class requires `Bearer <token>`, so it would reject every
request. This subclass accepts the bare form and still accepts `Bearer ...`
so that tooling (curl, Postman) keeps working.
"""

from rest_framework_simplejwt.authentication import JWTAuthentication


# Logged out, `localStorage.getItem("token")` is null and fetch stringifies it
# into the header, so these arrive as literal credentials on public endpoints
# such as /login. They mean "no token", not "a bad token" — rejecting them
# would 401 every login attempt before the view ever runs.
_EMPTY = {b"", b"null", b"undefined", b"Bearer null", b"Bearer undefined"}


class BareTokenJWTAuthentication(JWTAuthentication):
    def get_header(self, request):
        header = super().get_header(request)
        if header is None:
            return None
        header = header.strip()
        if header in _EMPTY:
            return None
        if b" " in header:
            return header
        # Bare token: synthesise the scheme SimpleJWT expects.
        return b"Bearer " + header
