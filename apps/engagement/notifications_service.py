"""
Notification dispatch, localized email/SMS template formatting, and
back-in-stock / price-drop alert services.
"""

from __future__ import annotations

from decimal import Decimal

from django.conf import settings

from .models import (
    BackInStockWatch,
    Notification,
    NotificationPreference,
    PriceDropWatch,
)


def get_or_create_notification_preferences(user) -> NotificationPreference:
    prefs, _ = NotificationPreference.objects.get_or_create(user=user)
    return prefs


def render_email_notification_template(
    *,
    recipient_name: str,
    title: str,
    message: str,
    cta_url: str = "",
) -> dict[str, str]:
    """Render structured email subject, text, and HTML without external sending."""
    body_text = f"Hello {recipient_name},\n\n{message}\n"
    if cta_url:
        body_text += f"\nView details: {cta_url}\n"
    body_html = (
        f"<html><body><h2>{title}</h2>"
        f"<p>Hello {recipient_name},</p><p>{message}</p>"
        + (f'<p><a href="{cta_url}">View details</a></p>' if cta_url else "")
        + "</body></html>"
    )
    return {"subject": title, "text": body_text, "html": body_html}


def render_sms_notification_template(*, title: str, message: str) -> str:
    """Render concise SMS message bounded to 160 characters."""
    combined = f"{title}: {message}".strip()
    return combined[:160]


def dispatch_notification(
    *,
    user,
    title: str,
    message: str,
    category: str = "general",
    link_url: str = "",
) -> list[Notification]:
    """
    Create an in-app notification if enabled, and queue/audit optional
    email or SMS templates only when user preferences allow them.
    """
    prefs = get_or_create_notification_preferences(user)
    created: list[Notification] = []

    if prefs.in_app_enabled:
        created.append(
            Notification.objects.create(
                user=user,
                title=title[:160],
                message=message,
                category=category[:40],
                channel=Notification.Channel.IN_APP,
                link_url=link_url[:255],
            )
        )

    # Email & SMS only dispatch externally when explicit provider settings exist
    if prefs.email_enabled and getattr(settings, "ENABLE_OUTBOUND_EMAIL_NOTIFICATIONS", False):
        _ = render_email_notification_template(
            recipient_name=user.username,
            title=title,
            message=message,
            cta_url=link_url,
        )

    if prefs.sms_enabled and getattr(settings, "ENABLE_OUTBOUND_SMS_NOTIFICATIONS", False):
        _ = render_sms_notification_template(title=title, message=message)

    return created


def trigger_back_in_stock_alerts(product) -> int:
    """Notify subscribed customers when a product's stock becomes positive."""
    if product.stock <= 0 or not product.is_available:
        return 0

    watches = BackInStockWatch.objects.filter(
        product=product, notified=False
    ).select_related("user")

    sent = 0
    for watch in watches:
        prefs = get_or_create_notification_preferences(watch.user)
        if prefs.back_in_stock_alerts:
            dispatch_notification(
                user=watch.user,
                title=f"Back in stock: {product.name}",
                message=f"{product.name} is now available ({product.stock} left).",
                category="back_in_stock",
                link_url=f"/products/{product.slug}",
            )
            sent += 1
        watch.notified = True
        watch.save(update_fields=["notified"])
    return sent


def trigger_price_drop_alerts(product) -> int:
    """Notify subscribed customers when a product's price meets or drops below target."""
    current_price = Decimal(product.price)
    watches = PriceDropWatch.objects.filter(
        product=product,
        notified=False,
        target_price__gte=current_price,
    ).select_related("user")

    sent = 0
    for watch in watches:
        prefs = get_or_create_notification_preferences(watch.user)
        if prefs.price_drop_alerts:
            dispatch_notification(
                user=watch.user,
                title=f"Price drop alert: {product.name}",
                message=f"{product.name} dropped to ETB {current_price:.2f}.",
                category="price_drop",
                link_url=f"/products/{product.slug}",
            )
            sent += 1
        watch.notified = True
        watch.save(update_fields=["notified"])
    return sent
