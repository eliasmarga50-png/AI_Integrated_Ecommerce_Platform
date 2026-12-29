


from django.contrib.auth.mixins import UserPassesTestMixin
from django.contrib.auth.views import redirect_to_login
from django.core.exceptions import PermissionDenied


class DashboardPermissionMixin(UserPassesTestMixin):
    """
    Base class for dashboard permissions.
    """

    raise_exception = True

    def handle_no_permission(self):
        if self.request.user.is_authenticated:
            raise PermissionDenied(
                "You do not have permission to access this dashboard."
            )

        return redirect_to_login(
            self.request.get_full_path(),
            self.get_login_url(),
            self.get_redirect_field_name(),
        )


class CustomerRequiredMixin(DashboardPermissionMixin):

    def test_func(self):
        return self.request.user.is_customer()


class SellerRequiredMixin(DashboardPermissionMixin):

    def test_func(self):
        return self.request.user.is_seller()


class AdminRequiredMixin(DashboardPermissionMixin):

    def test_func(self):
        return self.request.user.is_admin()
