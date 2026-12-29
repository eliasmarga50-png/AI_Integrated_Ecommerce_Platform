

from pathlib import Path

from decouple import config, Csv


# ============================================================
# BASE
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent


# ============================================================
# SECURITY
# ============================================================

SECRET_KEY = config("SECRET_KEY")

DEBUG = config(
    "DEBUG",
    default=True,
    cast=bool,
)

ALLOWED_HOSTS = config(
    "ALLOWED_HOSTS",
    default="127.0.0.1,localhost",
    cast=Csv(),
)


# ============================================================
# APPLICATIONS
# ============================================================

INSTALLED_APPS = [
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Project applications
    "rest_framework",
    "corsheaders",
    "apps.accounts.apps.AccountsConfig",
    "apps.products.apps.ProductsConfig",
    "apps.shops.apps.ShopsConfig",
    "apps.cart.apps.CartConfig",
    "apps.orders.apps.OrdersConfig",
    "apps.payments",
    "apps.reviews",
    "apps.ai.apps.AIConfig",
    "apps.dashboard.apps.DashboardConfig",
    "apps.engagement.apps.EngagementConfig",
]


# ============================================================
# MIDDLEWARE
# ============================================================

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# ============================================================
# URL / SERVER
# ============================================================

ROOT_URLCONF = "config.urls"

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


# ============================================================
# TEMPLATES
# ============================================================

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",

        "DIRS": [
            BASE_DIR / "templates",
        ],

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


# ============================================================
# DATABASE
# ============================================================

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}


# ============================================================
# AUTHENTICATION
# ============================================================

AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "UserAttributeSimilarityValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "MinimumLengthValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "CommonPasswordValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "NumericPasswordValidator"
        ),
    },
]

LOGIN_URL = "/accounts/login/"
LOGIN_REDIRECT_URL = "/"
LOGOUT_REDIRECT_URL = "/accounts/login/"


# ============================================================
# INTERNATIONALIZATION
# ============================================================

LANGUAGE_CODE = "en-us"

TIME_ZONE = config(
    "TIME_ZONE",
    default="UTC",
)

USE_I18N = True
USE_TZ = True


# ============================================================
# STATIC FILES
# ============================================================

STATIC_URL = "/static/"

STATICFILES_DIRS = [
    BASE_DIR / "static",
]

STATIC_ROOT = BASE_DIR / "staticfiles"


# ============================================================
# MEDIA FILES
# ============================================================

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "media"


# ============================================================
# CSRF
# ============================================================

CSRF_TRUSTED_ORIGINS = config(
    "CSRF_TRUSTED_ORIGINS",
    default="",
    cast=Csv(),
)


# ============================================================
# EMAIL
# ============================================================

EMAIL_BACKEND = config(
    "EMAIL_BACKEND",
    default="django.core.mail.backends.console.EmailBackend",
)

DEFAULT_FROM_EMAIL = config(
    "DEFAULT_FROM_EMAIL",
    default="webmaster@localhost",
)


# ============================================================
# PAYMENT CONFIGURATION
# ============================================================

# ------------------------------------------------------------
# Chapa
# ------------------------------------------------------------

CHAPA_SECRET_KEY = config(
    "CHAPA_SECRET_KEY",
    default="",
)

CHAPA_PUBLIC_KEY = config(
    "CHAPA_PUBLIC_KEY",
    default="",
)

CHAPA_CALLBACK_URL = config(
    "CHAPA_CALLBACK_URL",
    default="",
)



CHAPA_WEBHOOK_SECRET = config(
    "CHAPA_WEBHOOK_SECRET",
    default="",
)


# ------------------------------------------------------------
# Telebirr
# ------------------------------------------------------------

TELEBIRR_APP_ID = config(
    "TELEBIRR_APP_ID",
    default="",
)

TELEBIRR_APP_KEY = config(
    "TELEBIRR_APP_KEY",
    default="",
)

TELEBIRR_CALLBACK_URL = config(
    "TELEBIRR_CALLBACK_URL",
    default="",
)



TELEBIRR_WEBHOOK_SECRET = config(
    "TELEBIRR_WEBHOOK_SECRET",
    default="",
)


# ------------------------------------------------------------
# Stripe
# ------------------------------------------------------------

STRIPE_SECRET_KEY = config(
    "STRIPE_SECRET_KEY",
    default="",
)

STRIPE_PUBLIC_KEY = config(
    "STRIPE_PUBLIC_KEY",
    default="",
)

STRIPE_WEBHOOK_SECRET = config(
    "STRIPE_WEBHOOK_SECRET",
    default="",
)


# ------------------------------------------------------------
# PayPal
# ------------------------------------------------------------

PAYPAL_CLIENT_ID = config(
    "PAYPAL_CLIENT_ID",
    default="",
)

PAYPAL_CLIENT_SECRET = config(
    "PAYPAL_CLIENT_SECRET",
    default="",
)

PAYPAL_MODE = config(
    "PAYPAL_MODE",
    default="sandbox",
)



PAYPAL_WEBHOOK_SECRET = config(
    "PAYPAL_WEBHOOK_SECRET",
    default="",
)


CHAPA_RETURN_URL = config(
    "CHAPA_RETURN_URL",
    default="http://127.0.0.1:8000/payments/success/",
)

TELEBIRR_RETURN_URL = config(
    "TELEBIRR_RETURN_URL",
    default="http://127.0.0.1:8000/payments/success/",
)

TELEBIRR_BASE_URL = config(
    "TELEBIRR_BASE_URL",
    default="",
)

TELEBIRR_MERCHANT_ID = config(
    "TELEBIRR_MERCHANT_ID",
    default="",
)

TELEBIRR_PRIVATE_KEY = config(
    "TELEBIRR_PRIVATE_KEY",
    default="",
)

TELEBIRR_PUBLIC_KEY = config(
    "TELEBIRR_PUBLIC_KEY",
    default="",
)

PAYPAL_RETURN_URL = config(
    "PAYPAL_RETURN_URL",
    default="http://127.0.0.1:8000/payments/success/",
)

PAYPAL_CANCEL_URL = config(
    "PAYPAL_CANCEL_URL",
    default="http://127.0.0.1:8000/payments/cancel/",
)

PAYPAL_ENVIRONMENT = config(
    "PAYPAL_ENVIRONMENT",
    default="sandbox",
)


# ============================================================
# AI CONFIGURATION
# ============================================================

OPENAI_API_KEY = config(
    "OPENAI_API_KEY",
    default="",
)



GEMINI_API_KEY = config(
    "GEMINI_API_KEY",
    default="",
)

GEMINI_MODEL = config(
    "GEMINI_MODEL",
    default="gemini-2.5-flash-lite",
)


# ============================================================
# DEFAULT PRIMARY KEY
# ============================================================

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ============================================================
# MONGODB CONFIGURATION
# ============================================================

APP_ENV = config("APP_ENV", default="development")
MONGODB_URI = config("MONGODB_URI", default="")
MONGODB_DEV_DB = config("MONGODB_DEV_DB", default="ai_ecommerce_dev")
MONGODB_PROD_DB = config("MONGODB_PROD_DB", default="ai_ecommerce_prod")
MONGODB_TEST_DB = config("MONGODB_TEST_DB", default="ai_ecommerce_test")
MONGODB_CONNECT_TIMEOUT_MS = config(
    "MONGODB_CONNECT_TIMEOUT_MS",
    default=5000,
    cast=int,
)
MONGODB_SERVER_SELECTION_TIMEOUT_MS = config(
    "MONGODB_SERVER_SELECTION_TIMEOUT_MS",
    default=5000,
    cast=int,
)
MONGODB_MAX_POOL_SIZE = config(
    "MONGODB_MAX_POOL_SIZE",
    default=50,
    cast=int,
)
MONGODB_TLS_ENABLED = config(
    "MONGODB_TLS_ENABLED",
    default=True,
    cast=bool,
)

# ============================================================
# CORS / REST FRAMEWORK
# ============================================================

CORS_ALLOWED_ORIGINS = config(
    "CORS_ALLOWED_ORIGINS",
    default="http://127.0.0.1:3000,http://localhost:3000",
    cast=Csv(),
)
CORS_ALLOW_CREDENTIALS = True

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ),
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "anon": config("DRF_THROTTLE_ANON", default="120/minute"),
        "user": config("DRF_THROTTLE_USER", default="300/minute"),
    },
}

# ============================================================
# CACHING (REDIS WITH SAFE LOCMEM FALLBACK)
# ============================================================

REDIS_URL = config("REDIS_URL", default="")
if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "TIMEOUT": 300,
        }
    }
else:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "ai-ecommerce-local-cache",
            "TIMEOUT": 300,
        }
    }

CELERY_BROKER_URL = config("CELERY_BROKER_URL", default=REDIS_URL or "memory://")
CELERY_RESULT_BACKEND = config("CELERY_RESULT_BACKEND", default=REDIS_URL or "cache+memory://")

# ============================================================
# PRODUCTION HTTPS, COOKIE & HEADER HARDENING
# ============================================================

CSRF_TRUSTED_ORIGINS = config(
    "CSRF_TRUSTED_ORIGINS",
    default="http://127.0.0.1:8000,http://localhost:8000,http://127.0.0.1:3000,http://localhost:3000",
    cast=Csv(),
)
SECURE_SSL_REDIRECT = config("SECURE_SSL_REDIRECT", default=not DEBUG, cast=bool)
SESSION_COOKIE_SECURE = config("SESSION_COOKIE_SECURE", default=not DEBUG, cast=bool)
CSRF_COOKIE_SECURE = config("CSRF_COOKIE_SECURE", default=not DEBUG, cast=bool)
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = False
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
SECURE_HSTS_SECONDS = config(
    "SECURE_HSTS_SECONDS",
    default=31536000 if not DEBUG else 0,
    cast=int,
)
SECURE_HSTS_INCLUDE_SUBDOMAINS = not DEBUG
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# ============================================================
# STRUCTURED LOGGING (NO SENSITIVE PAYLOADS)
# ============================================================

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "standard": {
            "format": "[%(asctime)s] %(levelname)s %(name)s: %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "standard",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": config("LOG_LEVEL", default="INFO"),
    },
    "loggers": {
        "django.security": {
            "handlers": ["console"],
            "level": "WARNING",
            "propagate": False,
        },
    },
}

