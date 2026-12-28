"""
Phase 10 DRF REST API views for AI Seller Copilot and Admin Analytics.
"""

from __future__ import annotations

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsAdminRole, IsSellerRole
from apps.products.models import Product
from .admin_analytics import (
    apply_human_moderation_decision,
    build_admin_analytics_report,
    build_moderation_queue,
    export_admin_analytics_csv,
)
from .safety import PromptInjectionError
from .seller_copilot import (
    build_seller_insights,
    generate_listing_assist,
    get_seller_shop,
)
from .services import AIService
from .usage import AIUsageLimitExceeded


class SellerListingAssistAPIView(APIView):
    """AI listing generator & quality scorer for sellers (draft only, requires approval)."""

    permission_classes = [IsSellerRole]

    def post(self, request):
        shop = get_seller_shop(request.user)
        if not shop:
            return Response(
                {"detail": "Create your seller storefront before using AI listing assist."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = request.data or {}
        raw_title = str(data.get("title") or "").strip()
        if not raw_title:
            return Response(
                {"detail": "A product title or brief idea is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        notes = str(data.get("notes") or "").strip()
        current_description = str(data.get("description") or "").strip()
        price = data.get("price")
        has_image = bool(data.get("hasImage", False))
        provider = getattr(AIService(), "provider", None)

        try:
            payload = generate_listing_assist(
                user=request.user,
                raw_title=raw_title,
                notes=notes,
                current_description=current_description,
                price=price,
                has_image=has_image,
                provider=provider,
            )
        except PromptInjectionError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except AIUsageLimitExceeded as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_429_TOO_MANY_REQUESTS)

        return Response(payload, status=status.HTTP_200_OK)


class SellerInsightsAPIView(APIView):
    """Seller-isolated sales, inventory, pricing, review sentiment, and usage insights."""

    permission_classes = [IsSellerRole]

    def get(self, request):
        shop = get_seller_shop(request.user)
        if not shop:
            return Response(
                {"detail": "Create your seller storefront to view AI insights."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            threshold = max(0, int(request.query_params.get("lowStockThreshold", 5)))
        except (TypeError, ValueError):
            threshold = 5

        payload = build_seller_insights(
            user=request.user,
            shop=shop,
            low_stock_threshold=threshold,
        )
        return Response(payload, status=status.HTTP_200_OK)


class AdminAnalyticsAPIView(APIView):
    """Administrator-only marketplace KPIs, seller/category analytics, and AI report."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        raw_days = request.query_params.get("days", "30")
        days: int | None
        if str(raw_days).lower() == "all":
            days = None
        else:
            try:
                days = max(1, int(raw_days))
            except (TypeError, ValueError):
                days = 30

        category_slug = str(request.query_params.get("category") or "").strip() or None
        report = build_admin_analytics_report(days=days, category_slug=category_slug)
        return Response(report, status=status.HTTP_200_OK)


class AdminAnalyticsExportCSVAPIView(APIView):
    """Administrator-only CSV export of filtered marketplace analytics."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        raw_days = request.query_params.get("days", "30")
        days: int | None
        if str(raw_days).lower() == "all":
            days = None
        else:
            try:
                days = max(1, int(raw_days))
            except (TypeError, ValueError):
                days = 30

        category_slug = str(request.query_params.get("category") or "").strip() or None
        csv_body = export_admin_analytics_csv(days=days, category_slug=category_slug)
        response = HttpResponse(csv_body, content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="marketplace-ai-analytics.csv"'
        return response


class AdminModerationQueueAPIView(APIView):
    """AI-flagged product moderation queue requiring human administrator approval."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response({"items": build_moderation_queue()}, status=status.HTTP_200_OK)


class AdminModerationDecisionAPIView(APIView):
    """Explicit human administrator approval/rejection for an AI-flagged product."""

    permission_classes = [IsAdminRole]

    def post(self, request, product_id: int):
        product = get_object_or_404(Product, id=product_id)
        decision = str((request.data or {}).get("decision") or "").strip().lower()
        note = str((request.data or {}).get("note") or "").strip()

        try:
            result = apply_human_moderation_decision(
                admin_user=request.user,
                product=product,
                decision=decision,
                note=note,
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(result, status=status.HTTP_200_OK)
