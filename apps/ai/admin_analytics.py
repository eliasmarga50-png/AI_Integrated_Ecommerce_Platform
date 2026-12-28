"""
Admin AI Analytics, Moderation, and Executive Reporting module.

Provides privacy-conscious event recording, time/category-filtered KPI
aggregation (GMV, orders, conversion, seller & category performance),
suspicious activity indicators, AI-assisted product moderation requiring
human approval, and CSV export.
"""

from __future__ import annotations

import csv
import io
from datetime import timedelta
from decimal import Decimal
from typing import Any

from django.db.models import Avg, Count, Q, Sum
from django.utils import timezone

from apps.orders.models import Order, OrderItem
from apps.payments.models import Payment
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop
from .models import AIAnalyticsLog, AIUsageLog, SearchQuery
from .safety import redact_sensitive_fields

ALLOWED_EVENT_TYPES = {
    "product_view",
    "search_executed",
    "add_to_cart",
    "checkout_completed",
    "seller_ai_assist",
    "admin_moderation_decision",
}

SUSPICIOUS_KEYWORDS = {
    "counterfeit",
    "replica",
    "fake",
    "scam",
    "illegal",
    "weapon",
}


def record_marketplace_event(
    *,
    event: str,
    user=None,
    metadata: dict[str, Any] | None = None,
) -> AIAnalyticsLog:
    """
    Record a privacy-conscious analytics event, stripping sensitive fields
    and normalizing the event name.
    """
    safe_event = event if event in ALLOWED_EVENT_TYPES else f"custom:{event[:60]}"
    raw_meta = metadata or {}
    cleaned_meta = {
        str(k): redact_sensitive_fields(str(v))
        for k, v in raw_meta.items()
        if str(k).lower() not in {"password", "token", "secret", "email", "phone", "address"}
    }
    safe_user = user if (user is not None and getattr(user, "is_authenticated", False)) else None
    return AIAnalyticsLog.objects.create(
        event=safe_event,
        user=safe_user,
        metadata=cleaned_meta,
    )


def _date_cutoff(days: int | None):
    if days is None or days <= 0:
        return None
    return timezone.now() - timedelta(days=days)


def build_admin_analytics_report(
    *,
    days: int | None = 30,
    category_slug: str | None = None,
) -> dict[str, Any]:
    """
    Aggregate marketplace KPIs, seller/category performance, suspicious activity
    indicators, support/complaint summaries, AI usage monitoring, and an
    executive summary.
    """
    cutoff = _date_cutoff(days)
    orders_qs = Order.objects.all()
    items_qs = OrderItem.objects.select_related("product", "product__category", "shop", "order")
    search_qs = SearchQuery.objects.all()
    usage_qs = AIUsageLog.objects.all()
    reviews_qs = Review.objects.select_related("product", "product__category")

    if cutoff is not None:
        orders_qs = orders_qs.filter(created_at__gte=cutoff)
        items_qs = items_qs.filter(order__created_at__gte=cutoff)
        search_qs = search_qs.filter(created_at__gte=cutoff)
        usage_qs = usage_qs.filter(created_at__gte=cutoff)
        reviews_qs = reviews_qs.filter(created_at__gte=cutoff)

    if category_slug:
        items_qs = items_qs.filter(product__category__slug=category_slug)
        reviews_qs = reviews_qs.filter(product__category__slug=category_slug)
        valid_order_ids = items_qs.values_list("order_id", flat=True).distinct()
        orders_qs = orders_qs.filter(id__in=valid_order_ids)

    non_cancelled_orders = orders_qs.exclude(status="cancelled")
    total_orders = orders_qs.count()
    completed_orders = non_cancelled_orders.count()

    if category_slug:
        gmv = items_qs.exclude(order__status="cancelled").aggregate(
            total=Sum("subtotal")
        )["total"] or Decimal("0.00")
    else:
        gmv = non_cancelled_orders.aggregate(total=Sum("total_amount"))["total"] or Decimal("0.00")

    search_count = search_qs.count()
    conversion_rate = (
        round((completed_orders / search_count) * 100, 2)
        if search_count > 0
        else (100.0 if completed_orders > 0 else 0.0)
    )

    # Seller performance
    seller_rows = list(
        items_qs.exclude(order__status="cancelled")
        .filter(shop__isnull=False)
        .values("shop_id", "shop__name", "shop__slug")
        .annotate(
            gmv=Sum("subtotal"),
            units=Sum("quantity"),
            orders=Count("order_id", distinct=True),
        )
        .order_by("-gmv")[:10]
    )
    seller_performance = [
        {
            "shopId": row["shop_id"],
            "shopName": row["shop__name"],
            "shopSlug": row["shop__slug"],
            "gmv": float(row["gmv"] or Decimal("0.00")),
            "unitsSold": int(row["units"] or 0),
            "orderCount": int(row["orders"] or 0),
        }
        for row in seller_rows
    ]

    # Category performance
    category_rows = list(
        items_qs.exclude(order__status="cancelled")
        .filter(product__category__isnull=False)
        .values("product__category__id", "product__category__name", "product__category__slug")
        .annotate(
            gmv=Sum("subtotal"),
            units=Sum("quantity"),
        )
        .order_by("-gmv")[:10]
    )
    category_performance = [
        {
            "categoryId": row["product__category__id"],
            "categoryName": row["product__category__name"],
            "categorySlug": row["product__category__slug"],
            "gmv": float(row["gmv"] or Decimal("0.00")),
            "unitsSold": int(row["units"] or 0),
        }
        for row in category_rows
    ]

    # Support & complaint issue summary (low-rated reviews)
    low_reviews = list(reviews_qs.filter(rating__lte=2).order_by("-created_at")[:10])
    support_issues = [
        {
            "reviewId": r.id,
            "productName": r.product.name,
            "rating": r.rating,
            "summary": r.comment[:160],
        }
        for r in low_reviews
    ]

    # Suspicious activity indicators
    suspicious_indicators: list[dict[str, Any]] = []
    failed_payments = Payment.objects.filter(status="failed").count()
    if failed_payments >= 3:
        suspicious_indicators.append(
            {
                "type": "repeated_failed_payments",
                "severity": "medium",
                "detail": f"{failed_payments} failed payment attempts recorded.",
            }
        )
    cancelled_orders = orders_qs.filter(status="cancelled").count()
    if total_orders >= 3 and (cancelled_orders / total_orders) > 0.4:
        suspicious_indicators.append(
            {
                "type": "high_cancellation_rate",
                "severity": "high",
                "detail": f"{cancelled_orders} of {total_orders} orders were cancelled.",
            }
        )

    # AI usage monitoring
    usage_agg = usage_qs.aggregate(
        total_requests=Count("id"),
        total_tokens=Sum("tokens_used"),
        total_cost=Sum("estimated_cost_usd"),
        avg_latency=Avg("latency_ms"),
    )
    usage_by_feature = list(
        usage_qs.values("feature")
        .annotate(requests=Count("id"), tokens=Sum("tokens_used"))
        .order_by("-requests")[:10]
    )

    # Executive narrative grounded strictly in aggregated metrics
    top_seller_name = seller_performance[0]["shopName"] if seller_performance else "N/A"
    executive_summary = (
        f"GMV stands at ETB {float(gmv):.2f} across {completed_orders} active orders "
        f"(conversion proxy: {conversion_rate}%). Top performing storefront: {top_seller_name}. "
        f"Flagged support complaints: {len(support_issues)}; suspicious indicators: {len(suspicious_indicators)}."
    )

    return {
        "filters": {
            "days": days,
            "categorySlug": category_slug or "",
        },
        "kpis": {
            "gmv": float(gmv),
            "totalOrders": total_orders,
            "activeOrders": completed_orders,
            "cancelledOrders": cancelled_orders,
            "searchCount": search_count,
            "conversionRatePercent": conversion_rate,
        },
        "sellerPerformance": seller_performance,
        "categoryPerformance": category_performance,
        "supportIssueSummaries": support_issues,
        "suspiciousActivityIndicators": suspicious_indicators,
        "aiUsageMonitoring": {
            "totalRequests": int(usage_agg["total_requests"] or 0),
            "totalTokens": int(usage_agg["total_tokens"] or 0),
            "estimatedCostUsd": float(usage_agg["total_cost"] or Decimal("0.00")),
            "averageLatencyMs": round(float(usage_agg["avg_latency"] or 0.0), 2),
            "byFeature": [
                {
                    "feature": row["feature"],
                    "requests": int(row["requests"]),
                    "tokens": int(row["tokens"] or 0),
                }
                for row in usage_by_feature
            ],
        },
        "executiveSummary": executive_summary,
    }


def build_moderation_queue(limit: int = 25) -> list[dict[str, Any]]:
    """
    Identify products needing human administrator review (e.g., suspicious
    keywords, zero-price anomalies, or unverified shop listings).
    Never auto-approves or auto-deletes.
    """
    products = (
        Product.objects.select_related("shop", "category")
        .order_by("-created_at")[:100]
    )
    queue: list[dict[str, Any]] = []
    for p in products:
        text = f"{p.name} {p.description}".lower()
        reasons: list[str] = []
        for kw in SUSPICIOUS_KEYWORDS:
            if kw in text:
                reasons.append(f"Contains flagged keyword '{kw}'")
        if p.price <= Decimal("0.00"):
            reasons.append("Zero or negative price anomaly")
        if not p.description or len(p.description.strip()) < 15:
            reasons.append("Insufficient product description")

        if reasons or not p.is_available:
            queue.append(
                {
                    "productId": p.id,
                    "name": p.name,
                    "slug": p.slug,
                    "shopName": p.shop.name if p.shop else "",
                    "categoryName": p.category.name if p.category else "",
                    "price": float(p.price),
                    "isAvailable": p.is_available,
                    "aiFlags": reasons or ["Pending availability review"],
                    "requiresHumanApproval": True,
                }
            )
        if len(queue) >= limit:
            break
    return queue


def apply_human_moderation_decision(
    *,
    admin_user,
    product: Product,
    decision: str,
    note: str = "",
) -> dict[str, Any]:
    """
    Apply an explicit human administrator moderation decision ('approve' or 'reject')
    and record an audit event.
    """
    normalized = decision.strip().lower()
    if normalized not in {"approve", "reject"}:
        raise ValueError("Decision must be 'approve' or 'reject'.")

    product.is_available = normalized == "approve"
    product.save(update_fields=["is_available", "updated_at"])

    record_marketplace_event(
        event="admin_moderation_decision",
        user=admin_user,
        metadata={
            "product_id": product.id,
            "decision": normalized,
            "note": note[:200],
        },
    )

    return {
        "productId": product.id,
        "name": product.name,
        "isAvailable": product.is_available,
        "decision": normalized,
        "approvedByHuman": True,
    }


def export_admin_analytics_csv(
    *,
    days: int | None = 30,
    category_slug: str | None = None,
) -> str:
    """Render the filtered admin analytics report as CSV text."""
    report = build_admin_analytics_report(days=days, category_slug=category_slug)
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["Section", "Metric / Name", "Value", "Extra"])
    kpis = report["kpis"]
    writer.writerow(["KPI", "GMV (ETB)", f"{kpis['gmv']:.2f}", ""])
    writer.writerow(["KPI", "Total Orders", kpis["totalOrders"], ""])
    writer.writerow(["KPI", "Active Orders", kpis["activeOrders"], ""])
    writer.writerow(["KPI", "Cancelled Orders", kpis["cancelledOrders"], ""])
    writer.writerow(["KPI", "Conversion Proxy (%)", kpis["conversionRatePercent"], ""])

    for s in report["sellerPerformance"]:
        writer.writerow(["Seller", s["shopName"], f"{s['gmv']:.2f}", f"orders={s['orderCount']}"])

    for c in report["categoryPerformance"]:
        writer.writerow(["Category", c["categoryName"], f"{c['gmv']:.2f}", f"units={c['unitsSold']}"])

    return output.getvalue()
