from pathlib import Path
import os
import sys
from urllib.parse import urlsplit
import dj_database_url
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / ".env")


def _clean_env(name: str, default: str = "") -> str:
    val = os.getenv(name, default).strip()
    if len(val) >= 2 and val[0] == val[-1] and val[0] in ('"', "'"):
        val = val[1:-1].strip()
    return val


SECRET_KEY = _clean_env("DJANGO_SECRET_KEY", "dev-insecure-change-in-production")
DEBUG = _clean_env("DJANGO_DEBUG", "False").lower() == "true"
ALLOWED_HOSTS = [h.strip() for h in _clean_env("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",") if h.strip()]
_render_host = _clean_env("RENDER_EXTERNAL_HOSTNAME", "")
if _render_host and _render_host not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(_render_host)

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third-party
    "corsheaders",
    "django_filters",
    "rest_framework",
    "drf_spectacular",
    # Explore FUNAAB domain apps
    "core.apps.CoreConfig",
    "apps.accounts",
    "apps.academics",
    "apps.marketplace",
    "apps.places",
    "apps.events",
    "apps.moderation",
    "apps.ticketing",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.middleware.gzip.GZipMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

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
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# Database: Lakebase Postgres on Neon (pooled -pooler at runtime; direct non-pooler for migrations & backups)
DATABASE_URL = _clean_env("DATABASE_URL", "")
DIRECT_DATABASE_URL = _clean_env("DIRECT_DATABASE_URL", "")
_cmd = sys.argv[1] if len(sys.argv) > 1 else ""
_is_test_cmd = _cmd == "test" and os.getenv("USE_LIVE_TEST_DB", "").lower() != "true"
_uses_direct_db_cmd = _cmd in {
    "migrate",
    "makemigrations",
    "showmigrations",
    "dbshell",
    "backup_users_data",
    "restore_users_data",
    "backup_status",
}
_active_db_url = (DIRECT_DATABASE_URL or DATABASE_URL) if _uses_direct_db_cmd else DATABASE_URL

if _active_db_url and not _is_test_cmd:
    DATABASES = {
        "default": dj_database_url.parse(
            _active_db_url,
            conn_max_age=0,  # Required for PgBouncer transaction pooling (-pooler)
            ssl_require=True,
        )
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": ":memory:" if _is_test_cmd else (BASE_DIR / "db.sqlite3"),
        }
    }

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Africa/Lagos"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
    },
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# CORS & CSRF
CORS_ALLOWED_ORIGINS = [
    o.strip().strip('"').strip("'")
    for o in _clean_env(
        "CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if o.strip()
]
_cors_regexes = [
    r.strip()
    for r in _clean_env("CORS_ALLOWED_ORIGIN_REGEXES", "").split(",")
    if r.strip()
]
if _cors_regexes:
    CORS_ALLOWED_ORIGIN_REGEXES = _cors_regexes

CSRF_TRUSTED_ORIGINS = [
    o.strip().strip('"').strip("'")
    for o in _clean_env("CSRF_TRUSTED_ORIGINS", "").split(",")
    if o.strip()
]
for _origin in [*CORS_ALLOWED_ORIGINS, _clean_env("RENDER_EXTERNAL_URL", "")]:
    if _origin and _origin not in CSRF_TRUSTED_ORIGINS:
        CSRF_TRUSTED_ORIGINS.append(_origin)

# Cache: per-worker RAM cache in front of Postgres-backed DatabaseCache in Neon ($0 extra cost)
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.db.DatabaseCache",
        "LOCATION": "django_cache_table",
    },
    "hot": {
        "BACKEND": (
            "django.core.cache.backends.dummy.DummyCache"
            if _is_test_cmd
            else "django.core.cache.backends.locmem.LocMemCache"
        ),
        "LOCATION": "explore-hot-cache",
        "OPTIONS": {"MAX_ENTRIES": 500},
    },
}

# DRF
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "apps.accounts.authentication.NeonJWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticatedOrReadOnly",
    ],
    "DEFAULT_PAGINATION_CLASS": "core.pagination.StandardPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
    ],
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "180/min",
        "user": "180/min",
        "sensitive": "10/hour",
    },
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "core.exceptions.custom_exception_handler",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Explore FUNAAB API",
    "DESCRIPTION": "Separate DRF backend for Explore FUNAAB powered by Neon (Lakebase Postgres, Neon Auth, Neon Object Storage).",
    "VERSION": "1.0.0",
}

# Neon Auth (Managed Better Auth)
NEON_AUTH_BASE_URL = _clean_env("NEON_AUTH_BASE_URL", "")
NEON_AUTH_JWKS_URL = _clean_env(
    "NEON_AUTH_JWKS_URL",
    f"{NEON_AUTH_BASE_URL.rstrip('/')}/.well-known/jwks.json" if NEON_AUTH_BASE_URL else "",
)
_neon_auth_parts = urlsplit(NEON_AUTH_BASE_URL) if NEON_AUTH_BASE_URL else None
_neon_auth_origin = (
    f"{_neon_auth_parts.scheme}://{_neon_auth_parts.netloc}"
    if _neon_auth_parts and _neon_auth_parts.scheme and _neon_auth_parts.netloc
    else ""
)
_env_issuer = _clean_env("NEON_AUTH_ISSUER", "")
NEON_AUTH_ISSUER = (
    [_env_issuer]
    if _env_issuer
    else list(dict.fromkeys([v for v in (_neon_auth_origin, NEON_AUTH_BASE_URL.rstrip("/")) if v]))
)

# Neon Object Storage (S3-compatible, path-style)
AWS_ENDPOINT_URL_S3 = _clean_env("AWS_ENDPOINT_URL_S3", "")
AWS_ACCESS_KEY_ID = _clean_env("AWS_ACCESS_KEY_ID", "")
AWS_SECRET_ACCESS_KEY = _clean_env("AWS_SECRET_ACCESS_KEY", "")
AWS_REGION = _clean_env("AWS_REGION", "us-east-2")
NEON_PRIVATE_BUCKET = _clean_env("NEON_PRIVATE_BUCKET", "explorefunaab")
NEON_PUBLIC_BUCKET = _clean_env("NEON_PUBLIC_BUCKET", "funaab-public")

# Automatic background cloud backup sync on user/profile/listing writes
_is_cli_utility = _is_test_cmd or _cmd in {
    "migrate",
    "makemigrations",
    "showmigrations",
    "dbshell",
    "collectstatic",
    "seed_funaab",
    "promote_admin",
    "backup_users_data",
    "restore_users_data",
    "backup_status",
}
BACKUP_ENCRYPTION_KEY = _clean_env("BACKUP_ENCRYPTION_KEY", "")
AUTO_BACKUP_ENABLED = (
    False
    if _is_test_cmd
    else (
        _clean_env("AUTO_BACKUP_ENABLED", "True").lower() == "true"
        and not _is_cli_utility
        and bool(AWS_ENDPOINT_URL_S3 and AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY and NEON_PRIVATE_BUCKET)
    )
)
AUTO_BACKUP_DEBOUNCE_SECONDS = int(_clean_env("AUTO_BACKUP_DEBOUNCE_SECONDS", "12") or 12)
AUTO_BACKUP_COOLDOWN_SECONDS = int(_clean_env("AUTO_BACKUP_COOLDOWN_SECONDS", "120") or 120)

# Feature switches (mirrored via /api/v1/features/)
FEATURES = {
    "ticketing": os.getenv("TICKETING_ENABLED", "False").lower() == "true",
    "communities": os.getenv("COMMUNITIES_ENABLED", "False").lower() == "true",
    "businessPortal": os.getenv("BUSINESS_PORTAL_ENABLED", "True").lower() == "true",
    "adminAnalytics": os.getenv("ADMIN_ANALYTICS_ENABLED", "False").lower() == "true",
    "collegePresidents": os.getenv("COLLEGE_PRESIDENTS_ENABLED", "True").lower() == "true",
    "ratings": os.getenv("RATINGS_ENABLED", "False").lower() == "true",
}
