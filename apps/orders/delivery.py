"""Delivery provider abstraction, service-area validation, and fee rules."""

from dataclasses import dataclass
from decimal import Decimal


SUPPORTED_SERVICE_AREAS: dict[str, Decimal] = {
    "jimma": Decimal("50.00"),
    "addis ababa": Decimal("80.00"),
    "adama": Decimal("75.00"),
    "hawassa": Decimal("85.00"),
    "bahir dar": Decimal("95.00"),
    "dire dawa": Decimal("95.00"),
}

EXPRESS_SURCHARGE = Decimal("70.00")


@dataclass(frozen=True)
class DeliveryQuote:
    """Calculated delivery quote for a city and method."""

    city: str
    method: str
    is_serviceable: bool
    fee: Decimal
    estimated_days: str


class BaseDeliveryProvider:
    """Abstract delivery provider interface."""

    provider_code = "base"

    def dispatch(self, *, order_number: str, city: str, address: str) -> dict:
        raise NotImplementedError


class ManualDeliveryProvider(BaseDeliveryProvider):
    """Seller/local courier manual delivery assignment provider."""

    provider_code = "manual"

    def dispatch(self, *, order_number: str, city: str, address: str) -> dict:
        return {
            "provider": self.provider_code,
            "trackingCode": f"DLV-{order_number[-8:]}",
            "city": city,
            "address": address,
            "status": "assigned",
        }


def calculate_delivery_quote(city: str, method: str = "standard") -> DeliveryQuote:
    """Evaluate service-area eligibility and delivery fee."""
    normalized = city.strip().lower()
    if method == "pickup":
        return DeliveryQuote(
            city=city,
            method="pickup",
            is_serviceable=True,
            fee=Decimal("0.00"),
            estimated_days="Same day pickup",
        )

    base_fee = SUPPORTED_SERVICE_AREAS.get(normalized)
    if base_fee is None:
        return DeliveryQuote(
            city=city,
            method=method,
            is_serviceable=False,
            fee=Decimal("0.00"),
            estimated_days="Unavailable",
        )

    fee = base_fee + (EXPRESS_SURCHARGE if method == "express" else Decimal("0.00"))
    days = "Same/Next day" if method == "express" else "1-3 business days"
    return DeliveryQuote(
        city=city,
        method=method,
        is_serviceable=True,
        fee=fee.quantize(Decimal("0.01")),
        estimated_days=days,
    )
