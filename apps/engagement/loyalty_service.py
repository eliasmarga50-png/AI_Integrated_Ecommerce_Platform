"""
Loyalty points earning/redemption and referral abuse-prevention services.
"""

from __future__ import annotations

import secrets
from decimal import Decimal

from django.db import transaction

from .models import (
    LoyaltyAccount,
    LoyaltyTransaction,
    ReferralCode,
    ReferralRedemption,
)

POINTS_PER_100_ETB = 10
ETB_PER_POINT = Decimal("1.00")
REFERRAL_BONUS_POINTS = 100


class LoyaltyValidationError(ValueError):
    """Raised when a loyalty or referral operation violates business rules."""


def get_or_create_loyalty_account(user) -> LoyaltyAccount:
    account, _ = LoyaltyAccount.objects.get_or_create(user=user)
    return account


@transaction.atomic
def earn_loyalty_points(
    *,
    user,
    points: int,
    reason: str,
    reference: str = "",
) -> LoyaltyAccount:
    if points <= 0:
        raise LoyaltyValidationError("Earned points must be positive.")

    account = LoyaltyAccount.objects.select_for_update().filter(user=user).first()
    if account is None:
        account = LoyaltyAccount.objects.create(user=user)

    account.points_balance += points
    account.lifetime_earned += points
    account.save(update_fields=["points_balance", "lifetime_earned", "updated_at"])

    LoyaltyTransaction.objects.create(
        account=account,
        tx_type=LoyaltyTransaction.Type.EARN,
        points=points,
        reason=reason[:180],
        reference=reference[:64],
    )
    return account


@transaction.atomic
def redeem_loyalty_points(
    *,
    user,
    points: int,
    reason: str = "Order discount redemption",
    reference: str = "",
) -> tuple[LoyaltyAccount, Decimal]:
    if points <= 0:
        raise LoyaltyValidationError("Redemption points must be positive.")

    account = LoyaltyAccount.objects.select_for_update().filter(user=user).first()
    if account is None or account.points_balance < points:
        raise LoyaltyValidationError("Insufficient loyalty points balance.")

    account.points_balance -= points
    account.save(update_fields=["points_balance", "updated_at"])

    LoyaltyTransaction.objects.create(
        account=account,
        tx_type=LoyaltyTransaction.Type.REDEEM,
        points=points,
        reason=reason[:180],
        reference=reference[:64],
    )
    etb_value = (Decimal(points) * ETB_PER_POINT).quantize(Decimal("0.01"))
    return account, etb_value


def get_or_create_referral_code(user) -> ReferralCode:
    existing = ReferralCode.objects.filter(owner=user).first()
    if existing:
        return existing
    prefix = (user.username[:6] or "USER").upper()
    suffix = secrets.token_hex(3).upper()
    code = f"{prefix}-{suffix}"
    return ReferralCode.objects.create(owner=user, code=code)


@transaction.atomic
def redeem_referral_code(*, user, code: str) -> ReferralRedemption:
    """
    Redeem a referral code with strict abuse prevention:
    - Rejects empty/unknown codes
    - Blocks self-referral
    - Blocks multiple referral redemptions per user
    """
    normalized = code.strip().upper()
    if not normalized:
        raise LoyaltyValidationError("Referral code is required.")

    ref = ReferralCode.objects.select_related("owner").filter(code__iexact=normalized).first()
    if ref is None:
        raise LoyaltyValidationError("Invalid referral code.")

    if ref.owner_id == user.id:
        raise LoyaltyValidationError("You cannot redeem your own referral code.")

    if ReferralRedemption.objects.filter(referred_user=user).exists():
        raise LoyaltyValidationError("You have already redeemed a referral code.")

    redemption = ReferralRedemption.objects.create(
        referral_code=ref,
        referred_user=user,
        bonus_awarded_points=REFERRAL_BONUS_POINTS,
    )
    earn_loyalty_points(
        user=ref.owner,
        points=REFERRAL_BONUS_POINTS,
        reason=f"Referral bonus for inviting {user.username}",
        reference=ref.code,
    )
    earn_loyalty_points(
        user=user,
        points=REFERRAL_BONUS_POINTS,
        reason=f"Welcome referral bonus via {ref.code}",
        reference=ref.code,
    )
    return redemption
