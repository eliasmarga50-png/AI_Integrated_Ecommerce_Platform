"""DRF API views for Customer, Seller, and Administrator dashboards with strict RBAC."""

from django.db.models import Avg, Count, Sum
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsAdminRole, IsSellerRole
from apps.accounts.api_views import serialize_user
from apps.accounts.models import User
from apps.orders.models import Order
from apps.payments.models import Payment
from apps.products.api_views import _serialize_product, _serialize_shop
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop


def _serialize_order(order: Order) -> dict:
    return {
        "id": str(order.id),
        "orderNumber": order.order_number,
        "status": order.status,
        "totalAmount": float(order.total_amount),
        "currency": order.currency,
        "shippingAddress": order.shipping_address,
        "shippingCity": order.shipping_city,
        "shippingPhone": order.shipping_phone,
        "createdAt": order.created_at.isoformat(),
        "items": [
            {
                "id": str(item.id),
                "productName": item.product_name,
                "unitPrice": float(item.unit_price),
                "quantity": item.quantity,
                "subtotal": float(item.subtotal),
            }
            for item in order.items.all()
        ],
    }


class CustomerDashboardAPIView(APIView):
    """Customer-scoped dashboard summary (orders and reviews)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = (
            Order.objects.filter(user=request.user)
            .prefetch_related("items")
            .order_by("-created_at")[:20]
        )
        reviews = (
            Review.objects.filter(user=request.user)
            .select_related("product")
            .order_by("-created_at")[:20]
        )
        return Response(
            {
                "profile": serialize_user(request.user),
                "orders": [_serialize_order(o) for o in orders],
                "reviews": [
                    {
                        "id": str(r.id),
                        "productName": r.product.name,
                        "productSlug": r.product.slug,
                        "rating": r.rating,
                        "title": r.title,
                        "comment": r.comment,
                        "createdAt": r.created_at.isoformat(),
                    }
                    for r in reviews
                ],
            }
        )


class CustomerOrderDetailAPIView(APIView):
    """Customer-isolated order detail endpoint."""

    permission_classes = [IsAuthenticated]

    def get(self, request, order_number: str):
        order = get_object_or_404(
            Order.objects.prefetch_related("items"),
            order_number=order_number,
            user=request.user,
        )
        return Response(_serialize_order(order))


class SellerDashboardAPIView(APIView):
    """Seller-isolated dashboard returning only the seller's own shop, products, orders, and reviews."""

    permission_classes = [IsSellerRole]

    def get(self, request):
        shop = Shop.objects.filter(owner=request.user).select_related("owner").first()
        if not shop:
            return Response(
                {
                    "shop": None,
                    "products": [],
                    "stats": {
                        "totalProducts": 0,
                        "lowStockCount": 0,
                        "totalOrders": 0,
                        "totalRevenue": 0.0,
                    },
                    "orders": [],
                    "reviews": [],
                }
            )

        products_qs = (
            Product.objects.filter(shop=shop)
            .select_related("category", "shop", "shop__owner")
            .prefetch_related("images")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                rev_count=Count("reviews", distinct=True),
            )
            .order_by("-created_at")
        )
        orders_qs = (
            Order.objects.filter(items__product__shop=shop)
            .distinct()
            .prefetch_related("items")
            .order_by("-created_at")[:25]
        )
        reviews_qs = (
            Review.objects.filter(product__shop=shop)
            .select_related("product")
            .order_by("-created_at")[:25]
        )
        revenue = (
            orders_qs.aggregate(total=Sum("total_amount")).get("total") or 0
        )

        shop_payload = _serialize_shop(shop)
        shop_payload["description"] = shop.description
        shop_payload["isActive"] = shop.is_active

        return Response(
            {
                "shop": shop_payload,
                "products": [_serialize_product(p) for p in products_qs],
                "stats": {
                    "totalProducts": products_qs.count(),
                    "lowStockCount": products_qs.filter(stock__lte=5).count(),
                    "totalOrders": orders_qs.count(),
                    "totalRevenue": float(revenue),
                },
                "orders": [_serialize_order(o) for o in orders_qs],
                "reviews": [
                    {
                        "id": str(r.id),
                        "productName": r.product.name,
                        "productSlug": r.product.slug,
                        "rating": r.rating,
                        "title": r.title,
                        "comment": r.comment,
                        "createdAt": r.created_at.isoformat(),
                    }
                    for r in reviews_qs
                ],
            }
        )


class SellerShopAPIView(APIView):
    """Create or update the authenticated seller's own storefront."""

    permission_classes = [IsSellerRole]

    def post(self, request):
        data = request.data or {}
        name = str(data.get("name", "")).strip()
        description = str(data.get("description", "")).strip()
        is_active = bool(data.get("isActive", True))

        if len(name) < 3:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Shop name must be at least 3 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        shop = Shop.objects.filter(owner=request.user).first()
        if shop:
            shop.name = name
            shop.description = description
            shop.is_active = is_active
            shop.save(update_fields=["name", "description", "is_active", "updated_at"])
        else:
            base_slug = slugify(name) or f"shop-{request.user.id}"
            slug = base_slug
            counter = 1
            while Shop.objects.filter(slug=slug).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            shop = Shop.objects.create(
                owner=request.user,
                name=name,
                slug=slug,
                description=description,
                is_active=is_active,
            )
        return Response(_serialize_shop(shop), status=status.HTTP_201_CREATED)


class SellerProductsAPIView(APIView):
    """Create a product inside the authenticated seller's own storefront."""

    permission_classes = [IsSellerRole]

    def post(self, request):
        shop = Shop.objects.filter(owner=request.user).first()
        if not shop:
            return Response(
                {"code": "NO_SHOP", "message": "Create your storefront before adding products."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = request.data or {}
        name = str(data.get("name", "")).strip()
        description = str(data.get("description", "")).strip()
        category_id = data.get("categoryId")
        price = data.get("price", "0")
        stock = int(data.get("stock", 0))

        if len(name) < 2:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Product name is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        category = get_object_or_404(Category, pk=category_id)
        base_slug = slugify(name) or f"product-{shop.id}"
        slug = base_slug
        counter = 1
        while Product.objects.filter(slug=slug).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1

        product = Product.objects.create(
            category=category,
            shop=shop,
            name=name,
            slug=slug,
            description=description or name,
            price=price,
            stock=max(0, stock),
            is_available=stock > 0,
        )
        return Response(_serialize_product(product), status=status.HTTP_201_CREATED)


class SellerProductDetailAPIView(APIView):
    """Update or delete a product strictly owned by the requesting seller's shop."""

    permission_classes = [IsSellerRole]

    def patch(self, request, slug: str):
        product = get_object_or_404(Product, slug=slug, shop__owner=request.user)
        data = request.data or {}
        if "name" in data and str(data["name"]).strip():
            product.name = str(data["name"]).strip()
        if "description" in data:
            product.description = str(data["description"]).strip()
        if "price" in data:
            product.price = data["price"]
        if "stock" in data:
            product.stock = max(0, int(data["stock"]))
        if "isAvailable" in data:
            product.is_available = bool(data["isAvailable"])
        product.save()
        return Response(_serialize_product(product))

    def delete(self, request, slug: str):
        product = get_object_or_404(Product, slug=slug, shop__owner=request.user)
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminDashboardAPIView(APIView):
    """Administrator-only platform oversight, metrics, moderation, and reporting."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        total_revenue = (
            Payment.objects.filter(status=Payment.Status.COMPLETED)
            .aggregate(total=Sum("amount"))
            .get("total")
            or 0
        )
        users = User.objects.all().order_by("-created_at")[:50]
        shops = Shop.objects.select_related("owner").order_by("-created_at")[:50]
        products = (
            Product.objects.select_related("category", "shop", "shop__owner")
            .prefetch_related("images")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                rev_count=Count("reviews", distinct=True),
            )
            .order_by("-created_at")[:50]
        )
        categories = Category.objects.all().order_by("name")
        orders = Order.objects.prefetch_related("items").order_by("-created_at")[:50]

        return Response(
            {
                "metrics": {
                    "totalUsers": User.objects.count(),
                    "totalSellers": User.objects.filter(role=User.Role.SELLER).count(),
                    "totalShops": Shop.objects.count(),
                    "totalProducts": Product.objects.count(),
                    "totalOrders": Order.objects.count(),
                    "totalRevenue": float(total_revenue),
                },
                "users": [serialize_user(u) for u in users],
                "shops": [
                    {
                        **_serialize_shop(s),
                        "ownerUsername": s.owner.username,
                        "isActive": s.is_active,
                    }
                    for s in shops
                ],
                "products": [_serialize_product(p) for p in products],
                "categories": [
                    {
                        "id": str(c.id),
                        "name": c.name,
                        "slug": c.slug,
                        "description": c.description,
                    }
                    for c in categories
                ],
                "orders": [_serialize_order(o) for o in orders],
            }
        )


class AdminSellerVerifyAPIView(APIView):
    """Approve or revoke seller verification status."""

    permission_classes = [IsAdminRole]

    def patch(self, request, user_id: str):
        seller = get_object_or_404(User, pk=user_id, role=User.Role.SELLER)
        seller.is_verified = bool((request.data or {}).get("isVerified", True))
        seller.save(update_fields=["is_verified", "updated_at"])
        return Response(serialize_user(seller))


class AdminProductModerateAPIView(APIView):
    """Enable or hide a marketplace product during moderation."""

    permission_classes = [IsAdminRole]

    def patch(self, request, slug: str):
        product = get_object_or_404(Product, slug=slug)
        product.is_available = bool((request.data or {}).get("isAvailable", False))
        product.save(update_fields=["is_available", "updated_at"])
        return Response(_serialize_product(product))


class AdminCategoryCreateAPIView(APIView):
    """Create a new marketplace category."""

    permission_classes = [IsAdminRole]

    def post(self, request):
        data = request.data or {}
        name = str(data.get("name", "")).strip()
        description = str(data.get("description", "")).strip()
        if len(name) < 2:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Category name is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        slug = slugify(name)
        if Category.objects.filter(slug=slug).exists():
            return Response(
                {"code": "CONFLICT", "message": "Category already exists."},
                status=status.HTTP_409_CONFLICT,
            )
        cat = Category.objects.create(name=name, slug=slug, description=description)
        return Response(
            {"id": str(cat.id), "name": cat.name, "slug": cat.slug, "description": cat.description},
            status=status.HTTP_201_CREATED,
        )
