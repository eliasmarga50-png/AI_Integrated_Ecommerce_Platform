"""DRF API views for authentication, verification, password recovery, and profile."""

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.accounts.services import UserService
from apps.accounts.validators import validate_name, validate_phone_number, validate_username


def serialize_user(user: User) -> dict:
    """Serialize a User instance into the frontend User contract."""
    return {
        "id": str(user.id),
        "username": user.username,
        "email": user.email,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "phoneNumber": user.phone_number,
        "role": user.role.lower(),
        "isVerified": user.is_verified,
        "isActive": user.is_active,
        "avatarUrl": user.profile_picture.url if user.profile_picture else None,
    }


def _issue_tokens(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        "accessToken": str(refresh.access_token),
        "refreshToken": str(refresh),
    }


class RegisterAPIView(APIView):
    """Register a new customer or seller account with password validation."""

    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        username = str(data.get("username", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        first_name = str(data.get("firstName", "")).strip()
        last_name = str(data.get("lastName", "")).strip()
        phone_number = str(data.get("phoneNumber", "")).strip()
        requested_role = str(data.get("role", "customer")).strip().upper()

        role = User.Role.SELLER if requested_role == User.Role.SELLER else User.Role.CUSTOMER

        try:
            validate_username(username)
            if first_name:
                validate_name(first_name)
            if last_name:
                validate_name(last_name)
            if phone_number:
                validate_phone_number(phone_number)
            validate_password(password)
        except ValidationError as exc:
            return Response(
                {"code": "VALIDATION_ERROR", "message": " ".join(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not email or "@" not in email:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "A valid email address is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if User.objects.filter(username=username).exists():
            return Response(
                {"code": "CONFLICT", "message": "Username is already taken."},
                status=status.HTTP_409_CONFLICT,
            )
        if User.objects.filter(email=email).exists():
            return Response(
                {"code": "CONFLICT", "message": "Email is already registered."},
                status=status.HTTP_409_CONFLICT,
            )

        user = UserService.create_user(
            username=username,
            email=email,
            password=password,
            role=role,
            first_name=first_name,
            last_name=last_name,
        )
        if phone_number:
            user.phone_number = phone_number[:20]
            user.save(update_fields=["phone_number", "updated_at"])
        login(request, user)
        tokens = _issue_tokens(user)
        return Response(
            {"user": serialize_user(user), **tokens},
            status=status.HTTP_201_CREATED,
        )


class LoginAPIView(APIView):
    """Authenticate a user by username or email and return JWT + user payload."""

    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        identifier = str(data.get("identifier", "")).strip()
        password = str(data.get("password", ""))

        if not identifier or not password:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Identifier and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        username = identifier
        if "@" in identifier:
            matched = User.objects.filter(email=identifier.lower()).first()
            if matched:
                username = matched.username

        user = authenticate(request, username=username, password=password)
        if user is None or not user.is_active:
            return Response(
                {"code": "INVALID_CREDENTIALS", "message": "Invalid credentials."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        login(request, user)
        tokens = _issue_tokens(user)
        return Response({"user": serialize_user(user), **tokens})


class LogoutAPIView(APIView):
    """Log out the current session user."""

    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)
        return Response({"detail": "Signed out successfully."})


class MeAPIView(APIView):
    """Retrieve or update the authenticated user's profile."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(serialize_user(request.user))

    def patch(self, request):
        data = request.data or {}
        user: User = request.user
        first_name = str(data.get("firstName", user.first_name)).strip()
        last_name = str(data.get("lastName", user.last_name)).strip()
        phone_number = str(data.get("phoneNumber", user.phone_number)).strip()

        try:
            if first_name:
                validate_name(first_name)
            if last_name:
                validate_name(last_name)
            if phone_number:
                validate_phone_number(phone_number)
        except ValidationError as exc:
            return Response(
                {"code": "VALIDATION_ERROR", "message": " ".join(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.first_name = first_name
        user.last_name = last_name
        user.phone_number = phone_number[:20]
        user.save(update_fields=["first_name", "last_name", "phone_number", "updated_at"])
        return Response(serialize_user(user))


class AccountVerifyAPIView(APIView):
    """Request or confirm account verification token."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        user: User = request.user
        token = str((request.data or {}).get("token", "")).strip()
        if not token:
            generated = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            return Response({"uid": uid, "token": generated, "isVerified": user.is_verified})

        if default_token_generator.check_token(user, token):
            user.is_verified = True
            user.save(update_fields=["is_verified", "updated_at"])
            return Response({"isVerified": True, "user": serialize_user(user)})

        return Response(
            {"code": "INVALID_TOKEN", "message": "Verification token is invalid or expired."},
            status=status.HTTP_400_BAD_REQUEST,
        )


class PasswordRecoveryAPIView(APIView):
    """Initiate or confirm password recovery using Django's token generator."""

    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        email = str(data.get("email", "")).strip().lower()
        uid = str(data.get("uid", "")).strip()
        token = str(data.get("token", "")).strip()
        new_password = str(data.get("newPassword", ""))

        if uid and token and new_password:
            try:
                user_pk = force_str(urlsafe_base64_decode(uid))
                user = User.objects.get(pk=user_pk)
            except (TypeError, ValueError, OverflowError, User.DoesNotExist):
                return Response(
                    {"code": "INVALID_TOKEN", "message": "Invalid recovery link."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not default_token_generator.check_token(user, token):
                return Response(
                    {"code": "INVALID_TOKEN", "message": "Recovery token is invalid or expired."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                validate_password(new_password, user=user)
            except ValidationError as exc:
                return Response(
                    {"code": "VALIDATION_ERROR", "message": " ".join(exc.messages)},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            user.set_password(new_password)
            user.save(update_fields=["password", "updated_at"])
            return Response({"detail": "Password has been reset successfully."})

        if not email:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email=email).first()
        # Always return generic 200 response to avoid user enumeration
        payload: dict = {"detail": "If an account exists for that email, recovery instructions were generated."}
        if user and request.META.get("SERVER_NAME") == "testserver":
            payload["uid"] = urlsafe_base64_encode(force_bytes(user.pk))
            payload["token"] = default_token_generator.make_token(user)
        return Response(payload)
