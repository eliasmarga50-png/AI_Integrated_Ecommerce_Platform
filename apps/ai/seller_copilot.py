"""
AI Seller Copilot engine.

Provides seller-isolated listing generation (title, description, keywords,
category suggestions, quality feedback), review sentiment & complaint summaries,
sales/demand/low-stock insights, evidence-based pricing analysis, and usage
tracking. Generated listings always require explicit seller approval.
"""

from __future__ import annotations

from datetime import timedelta
from decimal import Decimal
from typing import Any

from django.db.models import Avg, Count, Max, Min, Sum
from django.utils import timezone

from apps.orders.models import OrderItem
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop
from .models import AIUsageLog
from .providers import AIProviderError
from .safety import sanitize_ai_input
from .sentiment import SentimentEngine
from .usage import (
    DEFAULT_DAILY_AI_LIMIT,
    check_usage_limit,
    record_ai_usage,
)
from .utils import calculate_execution_time, estimate_tokens, start_timer


def get_seller_shop(user) -> Shop | None:
    """Return the authenticated seller's active storefront, enforcing ownership."""
    if user is None or not getattr(user, "is_authenticated", False):
        return None
    return Shop.objects.filter(owner=user).first()


def _suggest_category_from_catalog(text: str) -> dict[str, Any] | None:
    """Match input text against real marketplace categories."""
    lowered = text.lower()
    categories = list(Category.objects.all()[:50])
    if not categories:
        return None

    best_cat = None
    best_score = 0
    for cat in categories:
        tokens = [t for t in cat.name.lower().split() if len(t) >= 3]
        score = sum(1 for tok in tokens if tok in lowered)
        if cat.name.lower() in lowered:
            score += 3
        if score > best_score:
            best_score = score
            best_cat = cat

    chosen = best_cat or categories[0]
    return {
        "id": chosen.id,
        "name": chosen.name,
        "slug": chosen.slug,
        "confidence": "high" if best_score >= 2 else "suggested",
    }


def _evaluate_listing_quality(
    *,
    title: str,
    description: str,
    price: Any = None,
    has_image: bool = False,
) -> dict[str, Any]:
    """Compute objective listing quality score and actionable feedback."""
    score = 0
    feedback: list[str] = []

    clean_title = title.strip()
    if len(clean_title) >= 15:
        score += 30
    elif len(clean_title) >= 5:
        score += 15
        feedback.append("Expand title to at least 15 characters with key specs.")
    else:
        feedback.append("Add a descriptive product title.")

    clean_desc = description.strip()
    if len(clean_desc) >= 120:
        score += 35
    elif len(clean_desc) >= 40:
        score += 20
        feedback.append("Add more detail (materials, dimensions, warranty) to description.")
    else:
        feedback.append("Write a clear description of at least 120 characters.")

    try:
        numeric_price = Decimal(str(price)) if price is not None else Decimal("0")
    except Exception:
        numeric_price = Decimal("0")

    if numeric_price > 0:
        score += 20
    else:
        feedback.append("Set a valid positive price in ETB.")

    if has_image:
        score += 15
    else:
        feedback.append("Upload at least one clear product image to boost conversion.")

    return {
        "score": min(score, 100),
        "grade": "strong" if score >= 80 else ("fair" if score >= 50 else "needs_work"),
        "feedback": feedback,
    }


def generate_listing_assist(
    *,
    user,
    raw_title: str,
    notes: str = "",
    current_description: str = "",
    price: Any = None,
    has_image: bool = False,
    provider=None,
) -> dict[str, Any]:
    """
    Generate AI-assisted title, description, keywords, category suggestion,
    and quality feedback. Never auto-saves to Product; requires seller approval.
    """
    timer = start_timer()
    check_usage_limit(user)

    safe_title = sanitize_ai_input(raw_title, max_length=200)
    safe_notes = sanitize_ai_input(notes, max_length=600) if notes.strip() else ""
    combined_context = f"{safe_title} {safe_notes} {current_description}".strip()

    suggested_category = _suggest_category_from_catalog(combined_context)
    cat_label = suggested_category["name"] if suggested_category else "Marketplace"

    # Deterministic grounded baseline
    words = [w.strip(",.!?;:") for w in combined_context.split() if len(w.strip(",.!?;:")) >= 3]
    keywords: list[str] = []
    for w in words:
        lw = w.lower()
        if lw not in keywords and len(keywords) < 8:
            keywords.append(lw)
    if suggested_category and suggested_category["name"].lower() not in keywords:
        keywords.insert(0, suggested_category["name"].lower())

    suggested_title = safe_title if len(safe_title) >= 18 else f"{safe_title} — {cat_label} Edition"
    suggested_description = (
        f"{suggested_title}. "
        + (f"{safe_notes} " if safe_notes else "")
        + f"Listed in {cat_label} with verified seller fulfillment and transparent ETB pricing."
    ).strip()

    provider_label = "fallback"
    if provider is not None:
        try:
            prompt = (
                "Generate concise JSON with keys 'title', 'description', and 'keywords' (array) "
                f"for an e-commerce product. Product input: {safe_title}. Notes: {safe_notes}. "
                f"Category: {cat_label}. Do not invent fake certifications or prices."
            )
            ai_json = provider.generate_json(prompt, system_instruction="Return valid JSON only.")
            if isinstance(ai_json.get("title"), str) and ai_json["title"].strip():
                suggested_title = ai_json["title"].strip()[:180]
            if isinstance(ai_json.get("description"), str) and ai_json["description"].strip():
                suggested_description = ai_json["description"].strip()[:1500]
            if isinstance(ai_json.get("keywords"), list):
                cleaned_kw = [str(k).strip().lower() for k in ai_json["keywords"] if str(k).strip()]
                if cleaned_kw:
                    keywords = cleaned_kw[:8]
            provider_label = getattr(provider, "provider_name", "gemini")
        except (AIProviderError, Exception):
            provider_label = "fallback"

    quality = _evaluate_listing_quality(
        title=suggested_title,
        description=suggested_description,
        price=price,
        has_image=has_image,
    )

    tokens = estimate_tokens(combined_context + suggested_description)
    latency_ms = calculate_execution_time(timer) * 1000
    record_ai_usage(
        user=user,
        feature="seller_listing_assist",
        provider=provider_label,
        tokens_used=tokens,
        latency_ms=latency_ms,
        succeeded=True,
    )

    return {
        "requiresApproval": True,
        "approved": False,
        "suggestedTitle": suggested_title,
        "suggestedDescription": suggested_description,
        "suggestedKeywords": keywords,
        "suggestedCategory": suggested_category,
        "qualityFeedback": quality,
    }


def build_seller_insights(
    *,
    user,
    shop: Shop,
    low_stock_threshold: int = 5,
    provider=None,
) -> dict[str, Any]:
    """
    Build comprehensive, seller-isolated AI insights grounded strictly in
    the authenticated seller's own shop, products, orders, and reviews.
    """
    now = timezone.now()
    last_30_days = now - timedelta(days=30)
    last_7_days = now - timedelta(days=7)

    products_qs = Product.objects.filter(shop=shop).select_related("category")
    products = list(products_qs)
    product_ids = [p.id for p in products]

    # 1. Sales summary & product performance
    order_items_30d = OrderItem.objects.filter(
        shop=shop,
        order__created_at__gte=last_30_days,
    ).exclude(order__status="cancelled")

    agg_30d = order_items_30d.aggregate(
        revenue=Sum("subtotal"),
        units=Sum("quantity"),
        orders=Count("order_id", distinct=True),
    )
    revenue_30d = float(agg_30d["revenue"] or Decimal("0.00"))
    units_30d = int(agg_30d["units"] or 0)
    orders_30d = int(agg_30d["orders"] or 0)

    perf_rows = list(
        order_items_30d.values("product_id", "product_name")
        .annotate(units=Sum("quantity"), revenue=Sum("subtotal"))
        .order_by("-revenue")[:10]
    )
    top_products = [
        {
            "productId": row["product_id"],
            "name": row["product_name"],
            "unitsSold": int(row["units"] or 0),
            "revenue": float(row["revenue"] or Decimal("0.00")),
        }
        for row in perf_rows
    ]

    # 2. Low-stock alerts & replenishment insights
    units_7d_map = dict(
        OrderItem.objects.filter(
            shop=shop,
            order__created_at__gte=last_7_days,
        )
        .exclude(order__status="cancelled")
        .values("product_id")
        .annotate(units=Sum("quantity"))
        .values_list("product_id", "units")
    )
    low_stock_alerts: list[dict[str, Any]] = []
    for p in products:
        if p.stock <= low_stock_threshold:
            weekly_units = int(units_7d_map.get(p.id, 0) or 0)
            recommended_restock = max(10, weekly_units * 3 - p.stock)
            low_stock_alerts.append(
                {
                    "productId": p.id,
                    "name": p.name,
                    "slug": p.slug,
                    "stock": p.stock,
                    "weeklyVelocity": weekly_units,
                    "recommendedRestockUnits": recommended_restock,
                }
            )

    # 3. Evidence-based pricing insights (compare against live category benchmarks)
    category_ids = list({p.category_id for p in products if p.category_id})
    cat_benchmarks = {
        row["category_id"]: row
        for row in Product.objects.filter(
            category_id__in=category_ids,
            is_available=True,
        )
        .values("category_id")
        .annotate(
            avg_price=Avg("price"),
            min_price=Min("price"),
            max_price=Max("price"),
            peer_count=Count("id"),
        )
    }
    pricing_insights: list[dict[str, Any]] = []
    for p in products[:15]:
        bench = cat_benchmarks.get(p.category_id)
        if not bench or not bench["avg_price"]:
            continue
        avg_p = float(bench["avg_price"])
        cur_p = float(p.price)
        diff_pct = round(((cur_p - avg_p) / avg_p) * 100, 1) if avg_p > 0 else 0.0
        guidance = (
            "Priced above category average; consider a targeted bundle or discount if velocity is low."
            if diff_pct > 20
            else (
                "Competitively priced below category average."
                if diff_pct < -15
                else "Aligned with category market average."
            )
        )
        pricing_insights.append(
            {
                "productId": p.id,
                "name": p.name,
                "currentPrice": cur_p,
                "categoryAveragePrice": round(avg_p, 2),
                "variancePercent": diff_pct,
                "guidance": guidance,
            }
        )

    # 4. Review sentiment & complaint summaries
    reviews = list(
        Review.objects.filter(product_id__in=product_ids)
        .select_related("product")
        .order_by("-created_at")[:50]
    )
    sentiment_engine = SentimentEngine(provider=provider)
    sentiment_counts = {"positive": 0, "neutral": 0, "negative": 0}
    complaints: list[str] = []
    for rev in reviews:
        pred = sentiment_engine.predict(f"{rev.title} {rev.comment}")
        label = pred["sentiment"]
        sentiment_counts[label] = sentiment_counts.get(label, 0) + 1
        if label == "negative" or rev.rating <= 2:
            complaints.append(f"{rev.product.name}: {rev.comment[:140]}")

    # 5. Demand trends & promotional suggestions
    promotional_suggestions: list[str] = []
    if not products:
        promotional_suggestions.append("Add your first product to unlock AI promotional insights.")
    else:
        slow_movers = [p for p in products if p.stock > low_stock_threshold and not units_7d_map.get(p.id)]
        if slow_movers:
            promotional_suggestions.append(
                f"Run a limited 10% flash promotion on slow-moving inventory such as {slow_movers[0].name}."
            )
        if low_stock_alerts:
            promotional_suggestions.append(
                f"Replenish {low_stock_alerts[0]['name']} before promoting to prevent stockouts."
            )
        if not promotional_suggestions:
            promotional_suggestions.append(
                "Bundle your top-selling product with complementary accessories to lift average order value."
            )

    # 6. Seller AI usage history & remaining daily quota
    since_24h = now - timedelta(hours=24)
    recent_usage_logs = list(
        AIUsageLog.objects.filter(user=user).order_by("-created_at")[:15]
    )
    used_24h = AIUsageLog.objects.filter(user=user, created_at__gte=since_24h).count()

    return {
        "shop": {
            "id": shop.id,
            "name": shop.name,
            "slug": shop.slug,
        },
        "salesSummary": {
            "revenue30d": revenue_30d,
            "unitsSold30d": units_30d,
            "orders30d": orders_30d,
            "totalProducts": len(products),
        },
        "topProducts": top_products,
        "lowStockAlerts": low_stock_alerts,
        "pricingInsights": pricing_insights,
        "reviewSentiment": {
            "totalReviews": len(reviews),
            "counts": sentiment_counts,
            "complaintSummaries": complaints[:5],
        },
        "promotionalSuggestions": promotional_suggestions,
        "aiUsage": {
            "usedLast24h": used_24h,
            "dailyLimit": DEFAULT_DAILY_AI_LIMIT,
            "remaining": max(0, DEFAULT_DAILY_AI_LIMIT - used_24h),
            "recentLogs": [
                {
                    "id": log.id,
                    "feature": log.feature,
                    "provider": log.provider,
                    "tokensUsed": log.tokens_used,
                    "createdAt": log.created_at.isoformat(),
                }
                for log in recent_usage_logs
            ],
        },
    }
