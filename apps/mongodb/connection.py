"""Secure MongoDB connection management with pooling, TLS, and test mock support."""

from dataclasses import dataclass
import threading
from typing import Any, Optional

from django.conf import settings
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.server_api import ServerApi


class MongoConfigurationError(ValueError):
    """Raised when MongoDB configuration is missing or invalid."""


@dataclass(frozen=True)
class MongoConfig:
    """Immutable MongoDB connection configuration."""

    uri: str
    dev_db: str = "ai_ecommerce_dev"
    prod_db: str = "ai_ecommerce_prod"
    test_db: str = "ai_ecommerce_test"
    app_env: str = "development"
    connect_timeout_ms: int = 5000
    server_selection_timeout_ms: int = 5000
    max_pool_size: int = 50
    tls_enabled: bool = True

    @classmethod
    def from_settings(cls) -> "MongoConfig":
        """Build configuration from Django settings."""
        return cls(
            uri=getattr(settings, "MONGODB_URI", ""),
            dev_db=getattr(settings, "MONGODB_DEV_DB", "ai_ecommerce_dev"),
            prod_db=getattr(settings, "MONGODB_PROD_DB", "ai_ecommerce_prod"),
            test_db=getattr(settings, "MONGODB_TEST_DB", "ai_ecommerce_test"),
            app_env=getattr(settings, "APP_ENV", "development"),
            connect_timeout_ms=getattr(settings, "MONGODB_CONNECT_TIMEOUT_MS", 5000),
            server_selection_timeout_ms=getattr(
                settings, "MONGODB_SERVER_SELECTION_TIMEOUT_MS", 5000
            ),
            max_pool_size=getattr(settings, "MONGODB_MAX_POOL_SIZE", 50),
            tls_enabled=getattr(settings, "MONGODB_TLS_ENABLED", True),
        )


def resolve_database_name(config: MongoConfig, environment: Optional[str] = None) -> str:
    """Return the database name for development, production, or test environments."""
    env = (environment or config.app_env or "development").strip().lower()
    if env in {"prod", "production"}:
        return config.prod_db
    if env in {"test", "testing"}:
        return config.test_db
    return config.dev_db


def validate_distinct_databases(config: MongoConfig) -> None:
    """Ensure development, production, and test database names do not collide."""
    names = {config.dev_db, config.prod_db, config.test_db}
    if len(names) < 3:
        raise MongoConfigurationError(
            "Development, production, and test MongoDB database names must be distinct."
        )


class MongoConnectionManager:
    """Thread-safe MongoDB client manager supporting Atlas TLS and mongomock."""

    def __init__(
        self,
        config: Optional[MongoConfig] = None,
        client_override: Optional[Any] = None,
    ) -> None:
        self.config = config or MongoConfig.from_settings()
        self._client: Optional[Any] = client_override
        self._lock = threading.Lock()

    def get_client(self) -> Any:
        """Return a pooled MongoClient (or injected mock client)."""
        if self._client is not None:
            return self._client

        with self._lock:
            if self._client is not None:
                return self._client

            if not self.config.uri:
                raise MongoConfigurationError(
                    "MONGODB_URI is not configured. Set it in environment variables."
                )

            kwargs: dict[str, Any] = {
                "connectTimeoutMS": self.config.connect_timeout_ms,
                "serverSelectionTimeoutMS": self.config.server_selection_timeout_ms,
                "maxPoolSize": self.config.max_pool_size,
                "retryWrites": True,
            }
            if self.config.uri.startswith("mongodb+srv://") or self.config.tls_enabled:
                kwargs["tls"] = True
                kwargs["server_api"] = ServerApi("1")

            self._client = MongoClient(self.config.uri, **kwargs)
            return self._client

    def get_database(self, environment: Optional[str] = None) -> Database:
        """Return the environment-appropriate MongoDB database handle."""
        db_name = resolve_database_name(self.config, environment=environment)
        return self.get_client()[db_name]

    def ping(self, environment: Optional[str] = None) -> bool:
        """Verify connectivity by issuing a ping command."""
        db = self.get_database(environment=environment)
        result = db.command("ping")
        return bool(result.get("ok") == 1)

    def close(self) -> None:
        """Close the underlying MongoDB client if open."""
        with self._lock:
            if self._client is not None:
                self._client.close()
                self._client = None
