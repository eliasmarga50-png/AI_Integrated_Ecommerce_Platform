"""Public REST API views for marketplace homepage and product discovery."""

from django.db.models import Avg, Count, Q
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart
from apps.products.models import Category, Product
from apps.shops.models import Shop


def _serialize_category(category: Category) -> dict:
    return {
        "id": str(category.id),
        "name": category.name,
        "slug": category.slug,
        "description": category.description,
    }


def _serialize_shop(shop: Shop) -> dict:
    return {
        "id": str(shop.id),
        "name": shop.name,
        "slug": shop.slug,
        "isVerified": bool(getattr(shop.owner, "is_verified", False)),
        "locationCity": "Jimma",
    }


def _serialize_product(product: Product) -> dict:
    images = [
        {
            "url": img.image.url if img.image else "",
            "altText": product.name,
            "isPrimary": img.is_primary,
        }
        for img in product.images.all()
        if img.image
    ]
    if not images and product.image:
        images = [{"url": product.image.url, "altText": product.name, "isPrimary": True}]

    return {
        "id": str(product.id),
        "name": product.name,
        "slug": product.slug,
        "description": product.description,
        "price": float(product.price),
        "currency": "ETB",
        "stock": product.stock,
        "isAvailable": product.is_available,
        "category": _serialize_category(product.category),
        "shop": _serialize_shop(product.shop) if product.shop else None,
        "images": images,
        "averageRating": round(float(getattr(product, "avg_rating", 0.0) or 0.0), 1),
        "reviewCount": int(getattr(product, "rev_count", 0) or 0),
    }


class HomepageAPIView(APIView):
    """Returns dynamic marketplace homepage sections from live database records."""

    permission_classes = [AllowAny]

    def get(self, request):
        base_qs = (
            Product.objects.filter(is_available=True)
            .select_related("category", "shop", "shop__owner")
            .prefetch_related("images")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                rev_count=Count("reviews", distinct=True),
            )
        )

        featured = [_serialize_product(p) for p in base_qs.order_by("-created_at")[:8]]
        trending = [
            _serialize_product(p)
            for p in base_qs.order_by("-rev_count", "-avg_rating", "-created_at")[:8]
        ]
        new_arrivals = [_serialize_product(p) for p in base_qs.order_by("-created_at")[:4]]
        best_selling = [
            _serialize_product(p)
            for p in base_qs.annotate(order_count=Count("order_items", distinct=True)).order_by(
                "-order_count", "-created_at"
            )[:4]
        ]
        categories = [_serialize_category(c) for c in Category.objects.all().order_by("name")[:12]]
        shops = [
            _serialize_shop(s)
            for s in Shop.objects.filter(is_active=True)
            .select_related("owner")
            .order_by("-created_at")[:6]
        ]

        cart_count = 0
        if request.user.is_authenticated:
            cart = Cart.objects.filter(owner=request.user).prefetch_related("items").first()
            if cart:
                cart_count = sum(item.quantity for item in cart.items.all())

        return Response(
            {
                "stats": {
                    "productCount": Product.objects.filter(is_available=True).count(),
                    "shopCount": Shop.objects.filter(is_active=True).count(),
                },
                "cartCount": cart_count,
                "categories": categories,
                "featuredProducts": featured,
                "trendingProducts": trending,
                "bestSellingProducts": best_selling,
                "newArrivals": new_arrivals,
                "featuredShops": shops,
                "banners": [
                    {
                        "id": "ai-discovery",
                        "eyebrow": "AI Shopping Assistant",
                        "title": "Compare products & budgets with grounded AI",
                        "description": "Ask for real-time recommendations backed by live seller inventory.",
                        "ctaLabel": "Open AI Assistant",
                        "href": "/ai/assistant",
                    },
                    {
                        "id": "seller-onboarding",
                        "eyebrow": "For Local Businesses",
                        "title": "Launch your multi-vendor storefront",
                        "description": "Manage products, stock, and Chapa/Telebirr payouts from one dashboard.",
                        "ctaLabel": "Start Selling",
                        "href": "/register?role=seller",
                    },
                ],
            }
        )
