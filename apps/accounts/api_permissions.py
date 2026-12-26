"""DRF role-based access control permissions for accounts, sellers, and admins."""

from rest_framework.permissions import BasePermission


class IsCustomerRole(BasePermission):
    """Allow access only to authenticated users with the CUSTOMER role."""

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_customer()
        )


class IsSellerRole(BasePermission):
    """Allow access only to authenticated users with the SELLER role."""

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_seller()
        )


class IsAdminRole(BasePermission):
    """Allow access only to authenticated users with the ADMIN role or superuser."""

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_admin() or request.user.is_superuser)
        )
