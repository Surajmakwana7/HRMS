"""Auth endpoints.

Paths and payload keys come from `APIs/login.js`, `APIs/user.js` and
`APIs/index.js` in the recovered client; they are not DRF conventions and must
not be normalised.
"""

import secrets
from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken

from core.envelope import fail, ok

from .models import User
from .serializers import UserSerializer

RESET_TOKEN_TTL = timedelta(hours=2)


def _issue(user):
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    """`AI_login` posts {loginOremail, password} and stores data.token /
    data.refreshToken."""
    identifier = (request.data.get("loginOremail") or "").strip()
    password = request.data.get("password") or ""
    if not identifier or not password:
        return fail("Please enter your username and password.")

    user = User.objects.filter(
        Q(username__iexact=identifier) | Q(email__iexact=identifier)
    ).first()
    # These answer 200 on purpose. The client's fetch layer treats **any**
    # 401 as an expired session: it silently tries a token refresh and, when
    # that fails, calls `logout()`. A wrong password answered with 401 would
    # therefore wipe the form and show the user nothing at all. A business
    # failure has to come back 200 with `status: false`, which is what
    # `validateHttpResponse` reads before routing to `onError`.
    if user is None or not user.check_password(password):
        return fail("Invalid credentials.", 200)
    if not user.is_active:
        return fail("This account is inactive. Please contact your administrator.", 200)

    token, refresh = _issue(user)
    User.objects.filter(pk=user.pk).update(is_login=True)
    return ok({"token": token, "refreshToken": refresh, "user": UserSerializer(user).data},
              message="Logged in successfully.")  # flat: client reads data.token


@api_view(["POST"])
@permission_classes([AllowAny])
def refresh_token(request):
    """Called directly by the fetch interceptor, outside the redux layer, so it
    reads `json.status`, `json.token` and `json.refreshToken` at the top level."""
    raw = request.data.get("refreshToken")
    if not raw:
        return fail("no_refresh_token", 401)
    try:
        refresh = RefreshToken(raw)
        user = User.objects.get(pk=refresh["user_id"])
    except Exception:
        return fail("refresh_failed", 401)
    if not user.is_active:
        return fail("refresh_rejected", 401)

    token, new_refresh = _issue(user)
    return ok({"token": token, "refreshToken": new_refresh})


@api_view(["GET"])
def get_user(request):
    return ok({"user": UserSerializer(request.user).data})


@api_view(["POST"])
def check_token(_request):
    return ok({"valid": True})


@api_view(["POST"])
@permission_classes([AllowAny])
def forgot_password(request):
    email = (request.data.get("email") or "").strip()
    user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
    if user:
        user.reset_token = secrets.token_urlsafe(32)
        user.reset_token_expires_at = timezone.now() + RESET_TOKEN_TTL
        user.is_forgot = True
        user.save(update_fields=["reset_token", "reset_token_expires_at", "is_forgot"])
        # Delivery is a deployment concern; the token is logged for now.
        print(f"[password-reset] {user.username}: /reset-password/{user.reset_token}")
    # Always the same answer, so the endpoint cannot be used to enumerate accounts.
    return ok(message="If that account exists, a reset link has been sent.")


def _user_for_reset(token):
    if not token:
        return None
    user = User.objects.filter(reset_token=token).first()
    if user is None or not user.reset_token_expires_at:
        return None
    if user.reset_token_expires_at < timezone.now():
        return None
    return user


@api_view(["POST"])
@permission_classes([AllowAny])
def reset_password_token_check(request):
    token = request.data.get("token")
    if _user_for_reset(token) is None:
        return fail("This reset link is invalid or has expired.", 410)
    return ok()


@api_view(["PUT"])
@permission_classes([AllowAny])
def reset_password(request, token):
    user = _user_for_reset(token)
    if user is None:
        return fail("This reset link is invalid or has expired.", 410)
    password = request.data.get("password") or ""
    if password != (request.data.get("confirmPassword") or ""):
        return fail("The passwords do not match.")
    if len(password) < 8:
        return fail("Password must be at least 8 characters.")

    user.set_password(password)
    user.reset_token = ""
    user.reset_token_expires_at = None
    user.is_forgot = False
    user.save()
    return ok(message="Password reset successfully.")


@api_view(["POST"])
def change_password(request):
    current = request.data.get("old_password") or ""
    new = request.data.get("new_password") or ""
    confirm = request.data.get("confirm_new_password") or ""
    if not request.user.check_password(current):
        return fail("Your current password is incorrect.")
    if new != confirm:
        return fail("The new passwords do not match.")
    if len(new) < 8:
        return fail("Password must be at least 8 characters.")

    request.user.set_password(new)
    request.user.is_forgot = False
    request.user.save()
    return ok(message="Password changed successfully.")
