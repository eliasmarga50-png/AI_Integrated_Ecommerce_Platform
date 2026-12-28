"""
DRF API views for In-App Notifications, Alert Subscriptions,
User Localization & Consent Preferences, and Support / Dispute Tickets.
"""

from __future__ import annotations

from decimal import Decimal, InvalidOperation

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.products.models import Product
from .models import (
    BackInStockWatch,
    Notification,
    PriceDropWatch,
    SupportTicket,
    TicketMessage,
    UserPreference,
)
from .notifications_service import get_or_create_notification_preferences


class NotificationListAndReadAPIView(APIView):
    """List user's in-app notifications or mark notifications as read."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = Notification.objects.filter(user=request.user)[:30]
        unread_count = Notification.objects.filter(user=request.user, is_read=False).count()
        return Response(
            {
                "unreadCount": unread_count,
                "items": [
                    {
                        "id": n.id,
                        "title": n.title,
                        "message": n.message,
                        "category": n.category,
                        "linkUrl": n.link_url,
                        "isRead": n.is_read,
                        "createdAt": n.created_at.isoformat(),
                    }
                    for n in items
                ],
            }
        )

    def post(self, request):
        notification_id = (request.data or {}).get("notificationId")
        if notification_id:
            Notification.objects.filter(user=request.user, pk=notification_id).update(is_read=True)
        else:
            Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"updated": True})


class NotificationPreferencesAPIView(APIView):
    """Retrieve or update notification channel and alert preferences."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        prefs = get_or_create_notification_preferences(request.user)
        return Response(
            {
                "inAppEnabled": prefs.in_app_enabled,
                "emailEnabled": prefs.email_enabled,
                "smsEnabled": prefs.sms_enabled,
                "backInStockAlerts": prefs.back_in_stock_alerts,
                "priceDropAlerts": prefs.price_drop_alerts,
                "orderUpdates": prefs.order_updates,
            }
        )

    def patch(self, request):
        prefs = get_or_create_notification_preferences(request.user)
        data = request.data or {}
        for field, key in [
            ("in_app_enabled", "inAppEnabled"),
            ("email_enabled", "emailEnabled"),
            ("sms_enabled", "smsEnabled"),
            ("back_in_stock_alerts", "backInStockAlerts"),
            ("price_drop_alerts", "priceDropAlerts"),
            ("order_updates", "orderUpdates"),
        ]:
            if key in data:
                setattr(prefs, field, bool(data[key]))
        prefs.save()
        return self.get(request)


class ProductAlertWatchAPIView(APIView):
    """Subscribe to back-in-stock or price-drop alerts for a product."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        product = get_object_or_404(Product, pk=data.get("productId"))
        watch_type = str(data.get("watchType") or "back_in_stock").strip()

        if watch_type == "price_drop":
            try:
                target_price = Decimal(str(data.get("targetPrice") or product.price))
            except (InvalidOperation, ValueError):
                return Response(
                    {"detail": "Valid targetPrice is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            watch, _ = PriceDropWatch.objects.update_or_create(
                user=request.user,
                product=product,
                defaults={"target_price": target_price, "notified": False},
            )
            return Response(
                {
                    "watchType": "price_drop",
                    "productId": product.id,
                    "targetPrice": float(watch.target_price),
                },
                status=status.HTTP_201_CREATED,
            )

        BackInStockWatch.objects.update_or_create(
            user=request.user,
            product=product,
            defaults={"notified": False},
        )
        return Response(
            {"watchType": "back_in_stock", "productId": product.id},
            status=status.HTTP_201_CREATED,
        )


class UserLocalizationAndConsentAPIView(APIView):
    """Persist language ('en', 'om', 'am'), ETB currency, delivery city, and consent."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        pref, _ = UserPreference.objects.get_or_create(user=request.user)
        return Response(
            {
                "language": pref.language,
                "currency": pref.currency,
                "preferredCity": pref.preferred_city,
                "marketingEmailConsent": pref.marketing_email_consent,
                "marketingSmsConsent": pref.marketing_sms_consent,
            }
        )

    def patch(self, request):
        pref, _ = UserPreference.objects.get_or_create(user=request.user)
        data = request.data or {}

        if "language" in data:
            lang = str(data["language"]).strip().lower()
            if lang not in {
                UserPreference.Language.ENGLISH,
                UserPreference.Language.AFAAN_OROMO,
                UserPreference.Language.AMHARIC,
            }:
                return Response(
                    {"detail": "Supported languages are 'en', 'om', and 'am'."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            pref.language = lang

        if "preferredCity" in data:
            pref.preferred_city = str(data["preferredCity"]).strip()[:100]
        if "marketingEmailConsent" in data:
            pref.marketing_email_consent = bool(data["marketingEmailConsent"])
        if "marketingSmsConsent" in data:
            pref.marketing_sms_consent = bool(data["marketingSmsConsent"])

        pref.save()
        return self.get(request)


class SupportTicketListCreateAPIView(APIView):
    """List or create customer support and dispute tickets."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.is_admin() or request.user.is_superuser:
            tickets = SupportTicket.objects.prefetch_related("messages__sender").all()[:40]
        else:
            tickets = SupportTicket.objects.filter(user=request.user).prefetch_related(
                "messages__sender"
            )[:40]

        return Response(
            {
                "items": [
                    {
                        "id": t.id,
                        "subject": t.subject,
                        "category": t.category,
                        "orderNumber": t.order_number,
                        "status": t.status,
                        "createdAt": t.created_at.isoformat(),
                        "messages": [
                            {
                                "id": m.id,
                                "sender": m.sender.username,
                                "body": m.body,
                                "createdAt": m.created_at.isoformat(),
                            }
                            for m in t.messages.all()
                        ],
                    }
                    for t in tickets
                ]
            }
        )

    def post(self, request):
        data = request.data or {}
        subject = str(data.get("subject") or "").strip()
        body = str(data.get("message") or "").strip()
        if len(subject) < 3 or len(body) < 5:
            return Response(
                {"detail": "Subject and message are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ticket = SupportTicket.objects.create(
            user=request.user,
            subject=subject[:180],
            category=str(data.get("category") or "general")[:40],
            order_number=str(data.get("orderNumber") or "").strip()[:64],
        )
        TicketMessage.objects.create(ticket=ticket, sender=request.user, body=body)
        return Response(
            {
                "id": ticket.id,
                "subject": ticket.subject,
                "status": ticket.status,
                "createdAt": ticket.created_at.isoformat(),
            },
            status=status.HTTP_201_CREATED,
        )


class SupportTicketMessageAPIView(APIView):
    """Reply to a support/dispute ticket or update status (admin)."""

    permission_classes = [IsAuthenticated]

    def post(self, request, ticket_id: int):
        ticket = get_object_or_404(SupportTicket, pk=ticket_id)
        is_admin = request.user.is_admin() or request.user.is_superuser
        if ticket.user_id != request.user.id and not is_admin:
            return Response(
                {"detail": "You do not have permission to access this ticket."},
                status=status.HTTP_403_FORBIDDEN,
            )

        data = request.data or {}
        body = str(data.get("message") or "").strip()
        if len(body) < 2:
            return Response(
                {"detail": "Message body is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        msg = TicketMessage.objects.create(ticket=ticket, sender=request.user, body=body)

        new_status = str(data.get("status") or "").strip()
        if is_admin and new_status in {
            SupportTicket.Status.OPEN,
            SupportTicket.Status.IN_PROGRESS,
            SupportTicket.Status.RESOLVED,
            SupportTicket.Status.CLOSED,
        }:
            ticket.status = new_status
            ticket.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "id": msg.id,
                "sender": request.user.username,
                "body": msg.body,
                "ticketStatus": ticket.status,
            },
            status=status.HTTP_201_CREATED,
        )
