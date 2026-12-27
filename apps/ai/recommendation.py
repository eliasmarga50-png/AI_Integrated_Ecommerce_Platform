


"""
Recommendation engine.

Responsible for generating product recommendations using
multiple recommendation strategies.
"""


from datetime import timedelta

from django.db.models import Avg, Count, Q
from django.utils import timezone

from apps.orders.models import OrderItem
from apps.products.models import Product
from .embeddings import (
    compute_text_embedding,
    cosine_similarity,
    ensure_product_embedding,
)
from .models import ProductEmbedding, RecommendationLog, SearchQuery
from .utils import remove_duplicate_items


class RecommendationEngine:
    """
    AI Recommendation Engine.
    
    """
    
    def __init__(self, provider=None):
    	self.provider=provider

    def recommend(self, user=None, limit=10):
        """
        Main recommendation entry point.
        """

        recommendations = []

        recommendations.extend(
            self.personalized(user)
        )

        recommendations.extend(
            self.popular()
        )

        recommendations.extend(
            self.trending()
        )

        recommendations = remove_duplicate_items(
            recommendations
        )
        
        # Fixed: Log is now correctly aligned inside the function
        RecommendationLog.objects.create(
            user=user,
            recommendation_type="mixed",
            recommended_products=[
                product.id
                for product in recommendations
            ],
        )

        return recommendations[:limit]

    # --------------------------------------------------
    # Personalized
    # --------------------------------------------------

    def personalized(self, user, limit=10):

        if user is None:
            return []

        purchased_categories = (
            Product.objects
            .filter(
                order_items__order__user=user,
            )
            .values(
                "category_id"
            )
            .annotate(
                purchases=Count(
                    "order_items"
                )
            )
            .order_by(
                "-purchases"
            )
            .values_list(
                "category_id",
                flat=True,
            )
        )

        category_ids = list(
            purchased_categories[:5]
        )

        if not category_ids:
            return []

        return list(
            Product.objects
            .filter(
                is_available=True,
                category_id__in=category_ids,
            )
            .exclude(
                order_items__order__user=user
            )
            .select_related("category")
            .distinct()
            .order_by("-created_at")[:limit]
        )

    def similar_products(
        self,
        product,
        limit=6,
    ):
        """
        Return products similar to the given product using category and
        text embedding similarity.
        """
        if product is None:
            return []

        candidates = list(
            Product.objects.filter(
                is_available=True,
                stock__gt=0,
            )
            .exclude(id=product.id)
            .select_related("category", "shop")[:150]
        )
        if not candidates:
            return []

        target_emb = ensure_product_embedding(product).vector
        existing = {
            emb.product_id: emb.vector
            for emb in ProductEmbedding.objects.filter(
                product_id__in=[c.id for c in candidates]
            )
        }

        scored: list[tuple[float, Product]] = []
        for candidate in candidates:
            vec = existing.get(candidate.id)
            if vec is None:
                vec = ensure_product_embedding(candidate).vector
            sim = cosine_similarity(target_emb, vec)
            if candidate.category_id == product.category_id:
                sim += 0.25
            scored.append((sim, candidate))

        scored.sort(key=lambda item: item[0], reverse=True)
        return [item[1] for item in scored[:limit]]

    # --------------------------------------------------
    # Frequently Bought Together
    # --------------------------------------------------

    def frequently_bought_together(
        self,
        product,
        limit=4,
    ):
        """
        Return products often purchased in the same orders.
        """
        if product is None:
            return []

        order_ids = list(
            OrderItem.objects.filter(product_id=product.id)
            .values_list("order_id", flat=True)
            .distinct()[:200]
        )
        if not order_ids:
            return []

        co_product_ids = list(
            OrderItem.objects.filter(order_id__in=order_ids)
            .exclude(product_id=product.id)
            .values("product_id")
            .annotate(pair_count=Count("id"))
            .order_by("-pair_count")
            .values_list("product_id", flat=True)[:limit]
        )
        if not co_product_ids:
            return []

        products_by_id = {
            p.id: p
            for p in Product.objects.filter(
                id__in=co_product_ids,
                is_available=True,
                stock__gt=0,
            ).select_related("category", "shop")
        }
        return [products_by_id[pid] for pid in co_product_ids if pid in products_by_id]

    # --------------------------------------------------
    # Trending
    # --------------------------------------------------

    def trending(
        self,
        limit=10,
    ):
        """
        Return trending products based on recent 30-day orders and ratings.
        """
        since = timezone.now() - timedelta(days=30)
        return list(
            Product.objects.filter(is_available=True, stock__gt=0)
            .select_related("category", "shop")
            .annotate(
                recent_orders=Count(
                    "order_items",
                    filter=Q(order_items__order__created_at__gte=since),
                ),
                avg_rating=Avg("reviews__rating"),
            )
            .order_by("-recent_orders", "-avg_rating", "-created_at")[:limit]
        )

    # --------------------------------------------------
    # Popular
    # --------------------------------------------------

    def popular(
        self,
        limit=10,
    ):
        """
        Return globally popular products.
        """

        return list(
           Product.objects
           .filter(is_available=True)
           .annotate(
              purchase_count=Count(
                  "order_items"
              )
           )
           .order_by(
              "-purchase_count",
              "-created_at"
           )[:limit]
        )

    # --------------------------------------------------
    # Recently Viewed
    # --------------------------------------------------

    def recently_viewed(
        self,
        user,
        limit=10,
    ):
        """
        Recommend products aligned with the user's recent search queries.
        """
        if user is None or not getattr(user, "is_authenticated", False):
            return []

        recent_queries = list(
            SearchQuery.objects.filter(user=user)
            .order_by("-created_at")
            .values_list("query", flat=True)[:5]
        )
        if not recent_queries:
            return []

        combined_query = " ".join(recent_queries)
        query_vec = compute_text_embedding(combined_query)
        candidates = list(
            Product.objects.filter(is_available=True, stock__gt=0)
            .select_related("category", "shop")[:100]
        )
        scored: list[tuple[float, Product]] = []
        for candidate in candidates:
            vec = ensure_product_embedding(candidate).vector
            sim = cosine_similarity(query_vec, vec)
            if sim > 0.05:
                scored.append((sim, candidate))

        scored.sort(key=lambda item: item[0], reverse=True)
        return [item[1] for item in scored[:limit]]

    # --------------------------------------------------
    # New Arrivals
    # --------------------------------------------------

    def new_arrivals(
        self,
        limit=10,
    ):
        """
        Recommend newly added products.
        """

        return list(
           Product.objects
           .filter(is_available=True)
           .order_by("-created_at")[:limit]
        )

    # --------------------------------------------------
    # Ranking
    # --------------------------------------------------

    def rank(
        self,
        products,
    ):
        """
        Final ranking algorithm.
        """
        return products

    def recommend_with_explanations(
        self,
        user=None,
        product=None,
        limit=10,
    ):
        """
        Return grounded product recommendations paired with human-readable
        explanation strings.
        """
        results: list[dict] = []
        seen_ids: set[int] = set()

        def _append(items, strategy: str, reason: str) -> None:
            for item in items:
                if item.id in seen_ids:
                    continue
                seen_ids.add(item.id)
                results.append(
                    {
                        "product": item,
                        "strategy": strategy,
                        "reason": reason,
                    }
                )
                if len(results) >= limit:
                    break

        if product is not None:
            _append(
                self.frequently_bought_together(product, limit=limit),
                "complementary",
                f"Frequently bought together with {product.name}",
            )
            if len(results) < limit:
                _append(
                    self.similar_products(product, limit=limit),
                    "similar",
                    f"Similar to {product.name}",
                )

        if user is not None and getattr(user, "is_authenticated", False):
            if len(results) < limit:
                _append(
                    self.personalized(user, limit=limit),
                    "personalized",
                    "Based on your past purchases",
                )
            if len(results) < limit:
                _append(
                    self.recently_viewed(user, limit=limit),
                    "browsing",
                    "Inspired by your recent searches",
                )

        if len(results) < limit:
            _append(
                self.trending(limit=limit),
                "trending",
                "Trending across the marketplace",
            )

        if len(results) < limit:
            _append(
                self.popular(limit=limit),
                "popular",
                "Popular with shoppers",
            )

        return results[:limit]
