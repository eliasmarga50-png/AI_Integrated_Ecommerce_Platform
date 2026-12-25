"""Public REST API views for marketplace homepage, catalog, product detail, and storefronts."""

from decimal import Decimal, InvalidOperation
from django.core.paginator import Paginator
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart
from apps.products.models import Category, Product
from apps.reviews.models import Review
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


class ProductCatalogAPIView(APIView):
    """Paginated, filterable, sortable product catalog endpoint."""

    permission_classes = [AllowAny]

    def get(self, request):
        qs = (
            Product.objects.all()
            .select_related("category", "shop", "shop__owner")
            .prefetch_related("images")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                rev_count=Count("reviews", distinct=True),
            )
        )

        q = request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(description__icontains=q)
                | Q(category__name__icontains=q)
                | Q(shop__name__icontains=q)
            )

        category_slug = request.query_params.get("category", "").strip()
        if category_slug:
            qs = qs.filter(category__slug=category_slug)

        shop_slug = request.query_params.get("seller", "").strip()
        if shop_slug:
            qs = qs.filter(shop__slug=shop_slug)

        in_stock = request.query_params.get("in_stock", "").strip().lower()
        if in_stock in {"true", "1", "yes"}:
            qs = qs.filter(is_available=True, stock__gt=0)

        min_price = request.query_params.get("min_price", "").strip()
        if min_price:
            try:
                qs = qs.filter(price__gte=Decimal(min_price))
            except (InvalidOperation, ValueError):
                pass

        max_price = request.query_params.get("max_price", "").strip()
        if max_price:
            try:
                qs = qs.filter(price__lte=Decimal(max_price))
            except (InvalidOperation, ValueError):
                pass

        sort = request.query_params.get("sort", "newest").strip()
        if sort == "price_asc":
            qs = qs.order_by("price", "-created_at")
        elif sort == "price_desc":
            qs = qs.order_by("-price", "-created_at")
        elif sort == "popular":
            qs = qs.order_by("-rev_count", "-avg_rating", "-created_at")
        else:
            qs = qs.order_by("-created_at")

        try:
            page_num = max(1, int(request.query_params.get("page", 1)))
        except ValueError:
            page_num = 1
        try:
            page_size = min(48, max(1, int(request.query_params.get("page_size", 12))))
        except ValueError:
            page_size = 12

        paginator = Paginator(qs, page_size)
        page_obj = paginator.get_page(page_num)

        return Response(
            {
                "items": [_serialize_product(p) for p in page_obj.object_list],
                "total": paginator.count,
                "page": page_obj.number,
                "pageSize": page_size,
                "totalPages": paginator.num_pages,
            }
        )


class ProductDetailAPIView(APIView):
    """Product detail endpoint including reviews and related products."""

    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        product = get_object_or_404(
            Product.objects.select_related("category", "shop", "shop__owner")
            .prefetch_related("images")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                rev_count=Count("reviews", distinct=True),
            ),
            slug=slug,
        )

        reviews = [
            {
                "id": str(r.id),
                "authorName": r.user.get_full_name() or r.user.username,
                "rating": r.rating,
                "title": r.title,
                "comment": r.comment,
                "isEdited": r.is_edited,
                "createdAt": r.created_at.isoformat(),
            }
            for r in Review.objects.filter(product=product)
            .select_related("user")
            .order_by("-created_at")[:10]
        ]

        related_qs = (
            Product.objects.filter(category=product.category, is_available=True)
            .exclude(id=product.id)
            .select_related("category", "shop", "shop__owner")
            .prefetch_related("images")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                rev_count=Count("reviews", distinct=True),
            )
            .order_by("-created_at")[:4]
        )

        payload = _serialize_product(product)
        payload["reviews"] = reviews
        payload["relatedProducts"] = [_serialize_product(p) for p in related_qs]
        return Response(payload)


class SearchSuggestionsAPIView(APIView):
    """Lightweight product & category search suggestions."""

    permission_classes = [AllowAny]

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        if len(q) < 2:
            return Response({"suggestions": []})

        products = Product.objects.filter(
            Q(name__icontains=q) | Q(category__name__icontains=q),
            is_available=True,
        ).values("name", "slug")[:6]

        return Response(
            {
                "suggestions": [
                    {"label": p["name"], "slug": p["slug"], "href": f"/products/{p['slug']}"}
                    for p in products
                ]
            }
        )


class CategoryListAPIView(APIView):
    """Public list of marketplace categories."""

    permission_classes = [AllowAny]

    def get(self, request):
        categories = [_serialize_category(c) for c in Category.objects.all().order_by("name")]
        return Response({"items": categories})


class ShopListAPIView(APIView):
    """Public list of active seller storefronts."""

    permission_classes = [AllowAny]

    def get(self, request):
        qs = Shop.objects.filter(is_active=True).select_related("owner").order_by("-created_at")
        if request.query_params.get("verified", "").lower() in {"true", "1"}:
            qs = qs.filter(owner__is_verified=True)
        return Response({"items": [_serialize_shop(s) for s in qs]})


class ShopDetailAPIView(APIView):
    """Public seller storefront detail with its active products."""

    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        shop = get_object_or_404(
            Shop.objects.select_related("owner"), slug=slug, is_active=True
        )
        products = (
            Product.objects.filter(shop=shop, is_available=True)
            .select_related("category", "shop", "shop__owner")
            .prefetch_related("images")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                rev_count=Count("reviews", distinct=True),
            )
            .order_by("-created_at")[:24]
        )
        shop_data = _serialize_shop(shop)
        shop_data["description"] = shop.description
        shop_data["products"] = [_serialize_product(p) for p in products]
        return Response(shop_data)
