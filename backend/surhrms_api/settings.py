import os
from datetime import timedelta
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DEBUG = os.getenv("DEBUG", "1") == "1"
SECRET_KEY = os.getenv("SECRET_KEY") or ("dev-only-change-me" if DEBUG else "")
if not SECRET_KEY:
    # Login tokens are signed with it, so a known key lets anyone log in as admin.
    raise ImproperlyConfigured("Set SECRET_KEY to a long random value, or DEBUG=1 for local work.")
# nginx passes on whether the visitor came over https, for links to uploaded files.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "*").split(",")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "django_filters",
    "core",
    "accounts",
    "employee_profile",
    "leave",
    "attendance",
    "projects",
    "recruitment",
    "workspace",
    "inventory",
    "assistant",
    "knowledge",
    "timesheet",
    "payroll",
    # runserver_plus, for the TLS dev server the microphone needs.
    "django_extensions",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "core.activity.ActivityLogMiddleware",
]

ROOT_URLCONF = "surhrms_api.urls"
WSGI_APPLICATION = "surhrms_api.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.getenv("DB_NAME", "surhrms"),
        "USER": os.getenv("DB_USER", os.getenv("USER", "postgres")),
        "PASSWORD": os.getenv("DB_PASSWORD", ""),
        "HOST": os.getenv("DB_HOST", "localhost"),
        "PORT": os.getenv("DB_PORT", "5434"),
    }
}

AUTH_USER_MODEL = "accounts.User"
AUTH_PASSWORD_VALIDATORS = []

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

# Files that must never be served by the static media handler, which has no
# authentication at all. Salary slips live here; they reach an employee only
# through a view that checks who is asking. See payroll/models.py.
PRIVATE_ROOT = BASE_DIR / "private"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["core.authentication.BareTokenJWTAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_PAGINATION_CLASS": "core.envelope.RowsPagination",
    "EXCEPTION_HANDLER": "core.envelope.exception_handler",
    "DEFAULT_FILTER_BACKENDS": ["django_filters.rest_framework.DjangoFilterBackend"],
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=int(os.getenv("ACCESS_TOKEN_HOURS", "8"))),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=int(os.getenv("REFRESH_TOKEN_DAYS", "30"))),
    "AUTH_HEADER_TYPES": ("Bearer",),
    "USER_ID_FIELD": "id",
    "USER_ID_CLAIM": "user_id",
}

# The client is a separate origin in every deployment, and it sends the token in
# a header rather than a cookie, so credentials are not needed.
CORS_ALLOW_ALL_ORIGINS = os.getenv("CORS_ALLOW_ALL", "1") == "1"
CORS_ALLOWED_ORIGINS = [o for o in os.getenv("CORS_ORIGINS", "").split(",") if o]

VAPID_PUBLIC_KEY = os.getenv("VAPID_PUBLIC_KEY", "")
VAPID_PRIVATE_KEY = os.getenv("VAPID_PRIVATE_KEY", "")
VAPID_CLAIM_EMAIL = os.getenv("VAPID_CLAIM_EMAIL", "admin@example.com")


# Leave accrual. The original server computes the monthly credit and does not
# publish the rule, so this is an inference — 1.5 days a month, 18 a year, the
# usual Indian earned-leave figure. See LIMITATIONS.md.
LEAVE_ACCRUAL_PER_MONTH = float(os.environ.get("LEAVE_ACCRUAL_PER_MONTH", "1.5"))
# The financial year opens in April.
FINANCIAL_YEAR_START_MONTH = 4


# --------------------------------------------------------------------------
# AskHR assistant
# --------------------------------------------------------------------------
# The key is `OPENAIKEY` in .env and is commonly written there wrapped in
# quotes; strip them, or requests fail with a confusing 401 while
# `models.list()` still succeeds.
OPENAI_API_KEY = (os.getenv("OPENAIKEY") or os.getenv("OPENAI_API_KEY") or "").strip().strip('"').strip("'")

# Chosen by measurement over gpt-6.2-sol and gpt-5.6-terra: all three drive
# tools correctly, this one was roughly twice as fast.
ASSISTANT_MODEL = os.getenv("ASSISTANT_MODEL", "gpt-6.1-terra")
