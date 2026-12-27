"""Grounded catalog retrieval (RAG) and natural-language query parsing for AI shopping."""

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
import re

from django.db.models import Avg, Count, Q

from apps.products.models import Product

BUDGET_UNDER_RE = re.compile(
    r"(?:under|below|less\s+than|max|budget(?:\s+of)?)\s*(?:etb|birr)?\s*(\d+(?:\.\d+)?)",
    re.IGNORECASE,
)
BUDGET_ABOVE_RE = re.compile(
    r"(?:over|above|more\s+than|min)\s*(?:etb|birr)?\s*(\d+(?:\.\d+)?)",
    re.IGNORECASE,
)
COMPARE_RE = re.compile(r"\b(?:compare|vs|versus|difference\s+between)\b", re.IGNORECASE)

STOP_WORDS = {
    "i", "me", "my", "need", "want", "find", "show", "looking", "for", "a", "an",
    "the", "with", "under", "below", "above", "over", "less", "than", "etb", "birr",
    "budget", "of", "compare", "vs", "versus", "products", "product", "please", "best",
    "cheap", "good", "and", "or", "in", "on", "to", "is", "are",
}


@dataclass(frozen=True)
class ParsedShoppingIntent:
    """Structured intent extracted from a natural-language shopping query."""

    keywords: list[str]
    max_budget: Decimal | None = None
    min_budget: Decimal | None = None
    is_comparison: bool = False
    in_stock_only: bool = True


def parse_shopping_intent(text: str) -> ParsedShoppingIntent:
    """Extract budget bounds, comparison intent, and keywords from natural language."""
    max_budget = None
    min_budget = None

    under_match = BUDGET_UNDER_RE.search(text)
    if under_match:
        try:
            max_budget = Decimal(under_match.group(1))
        except InvalidOperation:
            max_budget = None

    above_match = BUDGET_ABOVE_RE.search(text)
    if above_match:
        try:
            min_budget = Decimal(above_match.group(1))
        except InvalidOperation:
            min_budget = None

    tokens = re.findall(r"[a-zA-Z0-9]+", text.lower())
    keywords = [t for t in tokens if len(t) >= 2 and t not in STOP_WORDS and not t.isdigit()]

    return ParsedShoppingIntent(
        keywords=keywords[:8],
        max_budget=max_budget,
        min_budget=min_budget,
        is_comparison=bool(COMPARE_RE.search(text)),
        in_stock_only=True,
    )


def retrieve_grounded_products(query: str, limit: int = 6) -> tuple[list[Product], ParsedShoppingIntent]:
    """Retrieve real, in-stock marketplace products matching the parsed shopping intent."""
    intent = parse_shopping_intent(query)

    qs = (
        Product.objects.filter(is_available=True, stock__gt=0)
        .select_related("category", "shop", "shop__owner")
        .prefetch_related("images")
        .annotate(
            avg_rating=Avg("reviews__rating"),
            rev_count=Count("reviews", distinct=True),
        )
    )

    if intent.max_budget is not None:
        qs = qs.filter(price__lte=intent.max_budget)
    if intent.min_budget is not None:
        qs = qs.filter(price__gte=intent.min_budget)

    if intent.keywords:
        kw_filter = Q()
        for kw in intent.keywords:
            kw_filter |= (
                Q(name__icontains=kw)
                | Q(description__icontains=kw)
                | Q(category__name__icontains=kw)
                | Q(shop__name__icontains=kw)
            )
        qs = qs.filter(kw_filter)

    products = list(qs.distinct().order_by("-avg_rating", "-created_at")[:limit])
    return products, intent


def serialize_verified_product_card(product: Product) -> dict:
    """Serialize a verified Product instance for AI response cards."""
    primary_img = next(
        (img.image.url for img in product.images.all() if img.image and img.is_primary),
        None,
    )
    if not primary_img and product.image:
        primary_img = product.image.url

    return {
        "id": str(product.id),
        "name": product.name,
        "slug": product.slug,
        "price": float(product.price),
        "currency": "ETB",
        "stock": product.stock,
        "isAvailable": product.is_available,
        "category": product.category.name if product.category else None,
        "shopName": product.shop.name if product.shop else "ZemaMarket Direct",
        "shopVerified": bool(product.shop and getattr(product.shop.owner, "is_verified", False)),
        "imageUrl": primary_img,
        "averageRating": round(float(getattr(product, "avg_rating", 0.0) or 0.0), 1),
        "reviewCount": int(getattr(product, "rev_count", 0) or 0),
        "url": f"/products/{product.slug}",
    }


def format_catalog_context(products: list[Product]) -> str:
    """Format verified products into a compact, grounded context block for the LLM."""
    if not products:
        return "NO_MATCHING_PRODUCTS_IN_CATALOG"

    lines = []
    for p in products:
        shop_name = p.shop.name if p.shop else "ZemaMarket Direct"
        cat_name = p.category.name if p.category else "General"
        lines.append(
            f"- {p.name} | Price: ETB {p.price} | Stock: {p.stock} | Category: {cat_name} | Seller: {shop_name}"
        )
    return "\n".join(lines)
