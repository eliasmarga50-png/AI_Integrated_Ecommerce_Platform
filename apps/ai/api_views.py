"""
REST API views for Phase 9 AI Shopping Assistant & Intelligent Search.
"""

from __future__ import annotations

from django.db.models import Avg
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.products.models import Product
from .chatbot import ChatbotEngine
from .models import AIChatSession
from .rag import serialize_verified_product_card
from .recommendation import RecommendationEngine
from .safety import PromptInjectionError
from .search import SearchEngine
from .visual_search import (
    VisualSearchValidationError,
    search_similar_products_by_image,
)


class AIChatAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        message = str(request.data.get("message") or "").strip()
        if not message:
            return Response(
                {"detail": "Message is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        session_id = request.data.get("sessionId") or request.data.get("session_id")
        if session_id is not None:
            try:
                session_id = int(session_id)
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Invalid sessionId."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        user = request.user if request.user.is_authenticated else None
        engine = ChatbotEngine()

        try:
            chat_response = engine.chat(
                message=message,
                user=user,
                session_id=session_id,
            )
        except PromptInjectionError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "reply": chat_response.text,
                "sessionId": chat_response.session_id,
                "products": chat_response.products,
                "intent": chat_response.intent,
                "grounded": chat_response.grounded,
            },
            status=status.HTTP_200_OK,
        )


class AIChatHistoryAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get("sessionId")
        queryset = AIChatSession.objects.filter(user=request.user).order_by("-updated_at")

        if session_id:
            try:
                session = queryset.filter(id=int(session_id)).first()
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Invalid sessionId."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            session = queryset.first()

        if session is None:
            return Response({"sessionId": None, "messages": []})

        messages = [
            {
                "id": msg.id,
                "role": msg.role,
                "content": msg.content,
                "createdAt": msg.created_at.isoformat(),
            }
            for msg in session.messages.order_by("created_at")
        ]
        return Response({"sessionId": session.id, "messages": messages})


class AISearchAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        query = str(request.query_params.get("q") or "").strip()
        try:
            limit = min(max(int(request.query_params.get("limit", 12)), 1), 40)
        except (TypeError, ValueError):
            limit = 12

        engine = SearchEngine()
        user = request.user if request.user.is_authenticated else None
        products = engine.search(query, user=user, limit=limit) if query else []
        suggestions = engine.suggest_queries(query, limit=6)

        return Response(
            {
                "query": query,
                "results": [serialize_verified_product_card(p) for p in products],
                "suggestions": suggestions,
            }
        )


class AIRecommendationsAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        product_slug = str(request.query_params.get("productSlug") or "").strip()
        try:
            limit = min(max(int(request.query_params.get("limit", 8)), 1), 24)
        except (TypeError, ValueError):
            limit = 8

        anchor_product = None
        if product_slug:
            anchor_product = Product.objects.filter(
                slug=product_slug, is_available=True
            ).first()

        user = request.user if request.user.is_authenticated else None
        engine = RecommendationEngine()
        recommendations = engine.recommend_with_explanations(
            user=user,
            product=anchor_product,
            limit=limit,
        )

        return Response(
            {
                "items": [
                    {
                        "product": serialize_verified_product_card(entry["product"]),
                        "strategy": entry["strategy"],
                        "reason": entry["reason"],
                    }
                    for entry in recommendations
                ]
            }
        )


class AIVisualSearchAPIView(APIView):
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        uploaded_file = request.FILES.get("image")
        hint = str(request.data.get("hint") or "").strip()
        try:
            limit = min(max(int(request.data.get("limit", 8)), 1), 24)
        except (TypeError, ValueError):
            limit = 8

        try:
            payload = search_similar_products_by_image(
                uploaded_file,
                hint_query=hint,
                limit=limit,
            )
        except VisualSearchValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(payload, status=status.HTTP_200_OK)


class AIProductSummaryAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        product = get_object_or_404(
            Product.objects.select_related("category", "shop"),
            slug=slug,
            is_available=True,
        )
        agg = product.reviews.aggregate(avg_rating=Avg("rating"))
        review_count = product.reviews.count()
        avg_rating = round(float(agg["avg_rating"]), 2) if agg["avg_rating"] else None

        stock_label = (
            f"In stock ({product.stock} units available)"
            if product.stock > 0
            else "Currently out of stock"
        )
        highlights = [
            f"Category: {product.category.name}",
            f"Sold by: {product.shop.name}",
            f"Price: ETB {product.price}",
            stock_label,
        ]
        if review_count > 0 and avg_rating is not None:
            highlights.append(f"Customer rating: {avg_rating}/5 across {review_count} review(s)")
        else:
            highlights.append("Customer rating: No verified customer reviews yet")

        summary_text = (
            f"{product.name} is offered by {product.shop.name} in {product.category.name} "
            f"at ETB {product.price}. {stock_label}."
        )
        if review_count > 0 and avg_rating is not None:
            summary_text += f" Rated {avg_rating}/5 from {review_count} customer review(s)."

        return Response(
            {
                "product": serialize_verified_product_card(product),
                "summary": summary_text,
                "highlights": highlights,
                "reviewCount": review_count,
                "averageRating": avg_rating,
                "grounded": True,
            }
        )
