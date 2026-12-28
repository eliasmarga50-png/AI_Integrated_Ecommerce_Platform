"""
DRF API views for Wishlists, Shop Following, Product Q&A,
Review Helpfulness Voting, and Seller Review Responses.
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsSellerRole
from apps.products.api_views import _serialize_product
from apps.products.models import Product
from apps.reviews.models import Review
from apps.shops.models import Shop
from .models import (
    ProductQuestion,
    ReviewHelpfulVote,
    SellerReviewResponse,
    ShopFollower,
    WishlistItem,
)


class WishlistAPIView(APIView):
    """Retrieve, add, or remove items in the authenticated user's persistent wishlist."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = (
            WishlistItem.objects.filter(user=request.user)
            .select_related("product", "product__category", "product__shop")
            .prefetch_related("product__images")
        )
        return Response(
            {
                "items": [
                    {
                        "id": entry.id,
                        "addedAt": entry.created_at.isoformat(),
                        "product": _serialize_product(entry.product),
                    }
                    for entry in items
                ]
            }
        )

    def post(self, request):
        product_id = (request.data or {}).get("productId")
        product = get_object_or_404(Product, pk=product_id, is_available=True)
        item, created = WishlistItem.objects.get_or_create(
            user=request.user,
            product=product,
        )
        return Response(
            {
                "id": item.id,
                "created": created,
                "product": _serialize_product(product),
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def delete(self, request):
        product_id = request.query_params.get("productId") or (request.data or {}).get("productId")
        deleted, _ = WishlistItem.objects.filter(
            user=request.user,
            product_id=product_id,
        ).delete()
        return Response({"removed": bool(deleted)})


class ShopFollowAPIView(APIView):
    """Follow/unfollow a seller storefront and view follower status."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request, slug: str):
        shop = get_object_or_404(Shop, slug=slug, is_active=True)
        follower_count = ShopFollower.objects.filter(shop=shop).count()
        is_following = (
            ShopFollower.objects.filter(shop=shop, user=request.user).exists()
            if request.user.is_authenticated
            else False
        )
        return Response(
            {
                "shopSlug": shop.slug,
                "followerCount": follower_count,
                "isFollowing": is_following,
            }
        )

    def post(self, request, slug: str):
        shop = get_object_or_404(Shop, slug=slug, is_active=True)
        existing = ShopFollower.objects.filter(shop=shop, user=request.user).first()
        if existing:
            existing.delete()
            is_following = False
        else:
            ShopFollower.objects.create(shop=shop, user=request.user)
            is_following = True
        follower_count = ShopFollower.objects.filter(shop=shop).count()
        return Response(
            {
                "shopSlug": shop.slug,
                "followerCount": follower_count,
                "isFollowing": is_following,
            }
        )


class ProductQuestionListCreateAPIView(APIView):
    """Public Q&A listing and authenticated customer question submission."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request, slug: str):
        product = get_object_or_404(Product, slug=slug)
        questions = product.questions.select_related("user", "answered_by").all()[:30]
        return Response(
            {
                "items": [
                    {
                        "id": q.id,
                        "question": q.question,
                        "askedBy": q.user.username,
                        "answer": q.answer,
                        "answeredBy": q.answered_by.username if q.answered_by else None,
                        "answeredAt": q.answered_at.isoformat() if q.answered_at else None,
                        "createdAt": q.created_at.isoformat(),
                    }
                    for q in questions
                ]
            }
        )

    def post(self, request, slug: str):
        product = get_object_or_404(Product, slug=slug)
        text = str((request.data or {}).get("question") or "").strip()
        if len(text) < 5:
            return Response(
                {"detail": "Question must be at least 5 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        q = ProductQuestion.objects.create(
            product=product,
            user=request.user,
            question=text,
        )
        return Response(
            {
                "id": q.id,
                "question": q.question,
                "askedBy": request.user.username,
                "answer": "",
                "createdAt": q.created_at.isoformat(),
            },
            status=status.HTTP_201_CREATED,
        )


class ProductQuestionAnswerAPIView(APIView):
    """Allows the owning seller to answer a customer question on their product."""

    permission_classes = [IsSellerRole]

    def post(self, request, question_id: int):
        question = get_object_or_404(
            ProductQuestion.objects.select_related("product__shop"),
            pk=question_id,
        )
        if not question.product.shop or question.product.shop.owner_id != request.user.id:
            return Response(
                {"detail": "Only the product's owning seller can answer this question."},
                status=status.HTTP_403_FORBIDDEN,
            )
        answer = str((request.data or {}).get("answer") or "").strip()
        if len(answer) < 2:
            return Response(
                {"detail": "Answer text is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        question.answer = answer
        question.answered_by = request.user
        question.answered_at = timezone.now()
        question.save(update_fields=["answer", "answered_by", "answered_at"])
        return Response(
            {
                "id": question.id,
                "answer": question.answer,
                "answeredBy": request.user.username,
                "answeredAt": question.answered_at.isoformat(),
            }
        )


class ReviewHelpfulVoteAPIView(APIView):
    """Toggle helpful vote on a customer review."""

    permission_classes = [IsAuthenticated]

    def post(self, request, review_id: int):
        review = get_object_or_404(Review, pk=review_id)
        existing = ReviewHelpfulVote.objects.filter(review=review, user=request.user).first()
        if existing:
            existing.delete()
            voted = False
        else:
            ReviewHelpfulVote.objects.create(review=review, user=request.user)
            voted = True
        count = ReviewHelpfulVote.objects.filter(review=review).count()
        return Response({"reviewId": review.id, "helpfulCount": count, "voted": voted})


class SellerReviewResponseAPIView(APIView):
    """Allow owning seller to post or update an official response to a review."""

    permission_classes = [IsSellerRole]

    def post(self, request, review_id: int):
        review = get_object_or_404(
            Review.objects.select_related("product__shop"),
            pk=review_id,
        )
        if not review.product.shop or review.product.shop.owner_id != request.user.id:
            return Response(
                {"detail": "Only the owning seller can respond to this review."},
                status=status.HTTP_403_FORBIDDEN,
            )
        message = str((request.data or {}).get("message") or "").strip()
        if len(message) < 2:
            return Response(
                {"detail": "Response message is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        resp, _ = SellerReviewResponse.objects.update_or_create(
            review=review,
            defaults={"seller": request.user, "message": message},
        )
        return Response(
            {
                "reviewId": review.id,
                "message": resp.message,
                "seller": request.user.username,
                "updatedAt": resp.updated_at.isoformat(),
            }
        )
