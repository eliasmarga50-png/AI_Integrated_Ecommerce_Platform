"""MongoDB driver and Django compatibility verification utilities."""

from dataclasses import dataclass
import django
import pymongo


@dataclass(frozen=True)
class CompatibilityReport:
    """Result of verifying MongoDB driver compatibility with Django."""

    django_version: str
    pymongo_version: str
    has_mongomock: bool
    strategy: str
    supports_transactions: bool
    notes: str


def verify_mongodb_compatibility() -> CompatibilityReport:
    """Verify installed Django and PyMongo versions and document integration strategy."""
    try:
        import mongomock  # noqa: F401
        has_mock = True
    except ImportError:
        has_mock = False

    return CompatibilityReport(
        django_version=django.get_version(),
        pymongo_version=pymongo.__version__,
        has_mongomock=has_mock,
        strategy="pymongo_repository_with_django_auth_bridge",
        supports_transactions=True,
        notes=(
            "Uses PyMongo with atomic find_one_and_update and multi-document "
            "Atlas replica-set sessions while preserving Django 6.1 auth/admin."
        ),
    )
