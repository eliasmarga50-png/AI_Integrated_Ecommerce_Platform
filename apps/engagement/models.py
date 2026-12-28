"""
Marketplace engagement, promotions, loyalty, notifications, support,
and localization preference models.
"""

from __future__ import annotations

from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class WishlistItem(models.Model):
    """Persistent customer wishlist entry for a marketplace product."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wishlist_items",
    )
    product = models.ForeignKey(
        "products.Product",
        on_delete=models.CASCADE,
        related_name="wishlisted_by",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "product"],
                name="unique_wishlist_item_per_user",
            )
        ]

    def __str__(self) -> str:
        return f"{self.user} -> {self.product}"


class ShopFollower(models.Model):
    """Tracks customers following a seller storefront."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="followed_shops",
    )
    shop = models.ForeignKey(
        "shops.Shop",
        on_delete=models.CASCADE,
        related_name="followers",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "shop"],
                name="unique_shop_follower",
            )
        ]

    def __str__(self) -> str:
        return f"{self.user} follows {self.shop}"


class UserPreference(models.Model):
    """Persists customer language, currency, delivery region, and marketing consent."""

    class Language(models.TextChoices):
        ENGLISH = "en", "English"
        AFAAN_OROMO = "om", "Afaan Oromo"
        AMHARIC = "am", "Amharic"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="marketplace_preference",
    )
    language = models.CharField(
        max_length=8,
        choices=Language.choices,
        default=Language.ENGLISH,
    )
    currency = models.CharField(max_length=8, default="ETB")
    preferred_city = models.CharField(max_length=100, default="Addis Ababa", blank=True)
    marketing_email_consent = models.BooleanField(default=False)
    marketing_sms_consent = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.user} ({self.language}, {self.currency})"
