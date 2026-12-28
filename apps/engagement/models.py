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


class Coupon(models.Model):
    """Server-validated discount coupon supporting percentage or fixed ETB discounts."""

    class DiscountType(models.TextChoices):
        PERCENT = "percent", "Percentage"
        FIXED = "fixed", "Fixed ETB"

    code = models.CharField(max_length=40, unique=True)
    discount_type = models.CharField(
        max_length=16,
        choices=DiscountType.choices,
        default=DiscountType.PERCENT,
    )
    discount_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    min_order_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    max_uses = models.PositiveIntegerField(default=0)  # 0 means unlimited
    times_used = models.PositiveIntegerField(default=0)
    shop = models.ForeignKey(
        "shops.Shop",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="coupons",
    )
    starts_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_valid_now(self) -> bool:
        now = timezone.now()
        if not self.is_active:
            return False
        if self.starts_at and now < self.starts_at:
            return False
        if self.expires_at and now > self.expires_at:
            return False
        if self.max_uses > 0 and self.times_used >= self.max_uses:
            return False
        return True

    def __str__(self) -> str:
        return self.code


class CouponRedemption(models.Model):
    """Audit record of a user redeeming a coupon."""

    coupon = models.ForeignKey(
        Coupon,
        on_delete=models.CASCADE,
        related_name="redemptions",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="coupon_redemptions",
    )
    order_number = models.CharField(max_length=64, blank=True, default="")
    discount_applied = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    redeemed_at = models.DateTimeField(auto_now_add=True)


class Promotion(models.Model):
    """Scheduled seller or marketplace promotional campaign."""

    title = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    shop = models.ForeignKey(
        "shops.Shop",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="promotions",
    )
    discount_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("1.00"))],
    )
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_live(self) -> bool:
        now = timezone.now()
        return self.is_active and self.starts_at <= now <= self.ends_at

    def __str__(self) -> str:
        return self.title


class FlashSaleItem(models.Model):
    """Time-boxed promotional inventory allocation for a product."""

    promotion = models.ForeignKey(
        Promotion,
        on_delete=models.CASCADE,
        related_name="flash_items",
    )
    product = models.ForeignKey(
        "products.Product",
        on_delete=models.CASCADE,
        related_name="flash_sales",
    )
    sale_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    allocated_stock = models.PositiveIntegerField(default=1)
    sold_count = models.PositiveIntegerField(default=0)

    @property
    def remaining_stock(self) -> int:
        return max(0, self.allocated_stock - self.sold_count)


class LoyaltyAccount(models.Model):
    """Customer loyalty point balance."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="loyalty_account",
    )
    points_balance = models.PositiveIntegerField(default=0)
    lifetime_earned = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.user} ({self.points_balance} pts)"


class LoyaltyTransaction(models.Model):
    """Immutable audit trail for earned and redeemed loyalty points."""

    class Type(models.TextChoices):
        EARN = "earn", "Earned"
        REDEEM = "redeem", "Redeemed"

    account = models.ForeignKey(
        LoyaltyAccount,
        on_delete=models.CASCADE,
        related_name="transactions",
    )
    tx_type = models.CharField(max_length=12, choices=Type.choices)
    points = models.PositiveIntegerField()
    reason = models.CharField(max_length=180)
    reference = models.CharField(max_length=64, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class ReferralCode(models.Model):
    """Unique referral code owned by a marketplace user."""

    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="referral_code",
    )
    code = models.CharField(max_length=24, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.code


class ReferralRedemption(models.Model):
    """Tracks one-time referral redemption per referred user to prevent abuse."""

    referral_code = models.ForeignKey(
        ReferralCode,
        on_delete=models.CASCADE,
        related_name="redemptions",
    )
    referred_user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="referred_by_record",
    )
    bonus_awarded_points = models.PositiveIntegerField(default=100)
    redeemed_at = models.DateTimeField(auto_now_add=True)


class Notification(models.Model):
    """In-app notification record with optional email/SMS dispatch audit metadata."""

    class Channel(models.TextChoices):
        IN_APP = "in_app", "In-App"
        EMAIL = "email", "Email"
        SMS = "sms", "SMS"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    title = models.CharField(max_length=160)
    message = models.TextField()
    category = models.CharField(max_length=40, default="general")
    channel = models.CharField(
        max_length=16,
        choices=Channel.choices,
        default=Channel.IN_APP,
    )
    link_url = models.CharField(max_length=255, blank=True, default="")
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class NotificationPreference(models.Model):
    """Per-user channel and alert preferences."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notification_preference",
    )
    in_app_enabled = models.BooleanField(default=True)
    email_enabled = models.BooleanField(default=True)
    sms_enabled = models.BooleanField(default=False)
    back_in_stock_alerts = models.BooleanField(default=True)
    price_drop_alerts = models.BooleanField(default=True)
    order_updates = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)


class PriceDropWatch(models.Model):
    """Customer subscription for price-drop alerts on a product."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="price_drop_watches",
    )
    product = models.ForeignKey(
        "products.Product",
        on_delete=models.CASCADE,
        related_name="price_drop_watches",
    )
    target_price = models.DecimalField(max_digits=12, decimal_places=2)
    notified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "product"],
                name="unique_price_drop_watch",
            )
        ]


class BackInStockWatch(models.Model):
    """Customer subscription for back-in-stock alerts on an out-of-stock product."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="back_in_stock_watches",
    )
    product = models.ForeignKey(
        "products.Product",
        on_delete=models.CASCADE,
        related_name="back_in_stock_watches",
    )
    notified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "product"],
                name="unique_back_in_stock_watch",
            )
        ]


class ProductQuestion(models.Model):
    """Customer question on a product with optional seller answer."""

    product = models.ForeignKey(
        "products.Product",
        on_delete=models.CASCADE,
        related_name="questions",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="product_questions",
    )
    question = models.TextField()
    answer = models.TextField(blank=True, default="")
    answered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="answered_questions",
    )
    answered_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class ReviewHelpfulVote(models.Model):
    """Tracks one helpful vote per user per product review."""

    review = models.ForeignKey(
        "reviews.Review",
        on_delete=models.CASCADE,
        related_name="helpful_votes",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="review_helpful_votes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["review", "user"],
                name="unique_helpful_vote_per_user",
            )
        ]


class SellerReviewResponse(models.Model):
    """Official response from the owning seller to a customer review."""

    review = models.OneToOneField(
        "reviews.Review",
        on_delete=models.CASCADE,
        related_name="seller_response",
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="seller_review_responses",
    )
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class SupportTicket(models.Model):
    """Customer support and order dispute ticket."""

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        IN_PROGRESS = "in_progress", "In Progress"
        RESOLVED = "resolved", "Resolved"
        CLOSED = "closed", "Closed"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="support_tickets",
    )
    subject = models.CharField(max_length=180)
    category = models.CharField(max_length=40, default="general")
    order_number = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.OPEN,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]


class TicketMessage(models.Model):
    """Message thread entry inside a support or dispute ticket."""

    ticket = models.ForeignKey(
        SupportTicket,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ticket_messages",
    )
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
