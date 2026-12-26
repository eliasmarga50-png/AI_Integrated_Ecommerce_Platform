


from collections import defaultdict
from decimal import Decimal

from django.db import transaction

from apps.cart.api_views import (
    DEFAULT_DELIVERY_FEE_PER_SELLER,
    EXPRESS_DELIVERY_FEE_PER_SELLER,
    VAT_RATE,
    compute_coupon_discount,
)
from apps.cart.models import Cart, CartItem
from apps.products.models import Product

from .exceptions import (
    EmptyCartError,
    InsufficientStockError,
    ProductUnavailableError,
)
from .models import Order, OrderItem, SellerFulfillmentGroup
from .utils import generate_order_number


class OrderService:
    """
    Contains business logic related to Orders.
    """

    @staticmethod
    def calculate_order_total(cart):
        """
        Calculate the total price of all items in a cart.
        """

        total = Decimal("0.00")

        for cart_item in cart.items.select_related("product"):
            total += (
                cart_item.product.price
                * cart_item.quantity
            )

        return total

    @staticmethod
    @transaction.atomic
    def create_order_from_cart(
        cart,
        shipping_address,
        shipping_city,
        shipping_phone,
        delivery_method="standard",
        coupon_code="",
        idempotency_key=None,
        apply_fees=False,
    ):
        """
        Create a multi-vendor Order, OrderItems, and SellerFulfillmentGroups from a Cart.

        Locks cart items and product rows in sorted ID order to prevent
        double-checkout races, deadlocks, and inventory overselling.
        """
        if idempotency_key:
            existing = (
                Order.objects.filter(user=cart.owner, idempotency_key=idempotency_key)
                .prefetch_related("items", "fulfillment_groups")
                .first()
            )
            if existing:
                return existing

        Cart.objects.select_for_update().get(pk=cart.pk)
        cart_items = list(
            CartItem.objects.select_for_update()
            .filter(cart=cart, saved_for_later=False)
            .select_related("product", "product__shop")
        )

        if not cart_items:
            raise EmptyCartError(
                "Cannot create an order from an empty cart."
            )

        product_ids = sorted({cart_item.product_id for cart_item in cart_items})

        locked_products = {
            product.id: product
            for product in (
                Product.objects
                .select_for_update()
                .filter(id__in=product_ids)
                .order_by("id")
            )
        }

        for cart_item in cart_items:
            product = locked_products.get(
                cart_item.product_id
            )

            if product is None:
                raise ProductUnavailableError(
                    "One or more products are no longer available."
                )

            if not product.is_available:
                raise ProductUnavailableError(
                    f"{product.name} is no longer available."
                )

            if cart_item.quantity > product.stock:
                raise InsufficientStockError(
                    f"Insufficient stock for {product.name}."
                )

        order = Order.objects.create(
            user=cart.owner,
            order_number=generate_order_number(),
            idempotency_key=idempotency_key or None,
            total_amount=Decimal("0.00"),
            shipping_address=shipping_address,
            shipping_city=shipping_city,
            shipping_phone=shipping_phone,
            delivery_method=delivery_method,
        )

        subtotal_amount = Decimal("0.00")
        seller_subtotals = defaultdict(Decimal)

        for cart_item in cart_items:
            product = locked_products[cart_item.product_id]
            line_subtotal = (product.price * cart_item.quantity).quantize(Decimal("0.01"))

            OrderItem.objects.create(
                order=order,
                product=product,
                shop=product.shop,
                product_name=product.name,
                unit_price=product.price,
                quantity=cart_item.quantity,
                subtotal=line_subtotal,
                variant_sku=getattr(cart_item, "variant_sku", ""),
            )

            product.stock -= cart_item.quantity
            if product.stock == 0:
                product.is_available = False
            product.save(update_fields=["stock", "is_available", "updated_at"])

            subtotal_amount += line_subtotal
            seller_subtotals[product.shop_id] += line_subtotal

        per_seller_fee = Decimal("0.00")
        if apply_fees:
            per_seller_fee = (
                Decimal("0.00")
                if delivery_method == "pickup"
                else (
                    EXPRESS_DELIVERY_FEE_PER_SELLER
                    if delivery_method == "express"
                    else DEFAULT_DELIVERY_FEE_PER_SELLER
                )
            )

        for shop_id, s_subtotal in seller_subtotals.items():
            SellerFulfillmentGroup.objects.create(
                order=order,
                shop_id=shop_id,
                subtotal_amount=s_subtotal.quantize(Decimal("0.01")),
                delivery_fee=per_seller_fee,
            )

        discount_amount, applied_coupon = compute_coupon_discount(subtotal_amount, coupon_code)
        delivery_fee = (per_seller_fee * len(seller_subtotals)).quantize(Decimal("0.01"))
        taxable = max(Decimal("0.00"), subtotal_amount - discount_amount)
        tax_amount = (taxable * VAT_RATE).quantize(Decimal("0.01")) if apply_fees else Decimal("0.00")
        total_amount = (taxable + delivery_fee + tax_amount).quantize(Decimal("0.01"))

        order.subtotal_amount = subtotal_amount.quantize(Decimal("0.01"))
        order.discount_amount = discount_amount
        order.delivery_fee = delivery_fee
        order.tax_amount = tax_amount
        order.coupon_code = applied_coupon or ""
        order.total_amount = total_amount
        order.save()

        CartItem.objects.filter(cart=cart, saved_for_later=False).delete()
        return order

    @staticmethod
    def get_user_orders(user):
        """
        Return all orders belonging to a specific user.
        """

        return (
            Order.objects
            .filter(user=user)
            .prefetch_related("items")
        )

    @staticmethod
    def get_order(order_number, user):
        """
        Return a specific order belonging to a specific user.
        """

        return (
            Order.objects
            .prefetch_related("items")
            .get(
                order_number=order_number,
                user=user,
            )
        )
