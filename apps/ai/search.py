

"""
Search engine.

Responsible for intelligent product searching.

The engine is intentionally modular so it can evolve from
simple keyword searching to AI-powered semantic search.
"""

from django.db.models import Avg, Q

from apps.products.models import Category, Product
from .embeddings import (
    compute_text_embedding,
    cosine_similarity,
    ensure_product_embedding,
)
from .models import ProductEmbedding, SearchQuery
from .prompts import PromptLibrary
from .safety import PromptInjectionError, sanitize_ai_input
from .utils import (
    calculate_execution_time,
    normalize_text,
    remove_duplicate_items,
    start_timer,
)


class SearchEngine:
    """
    AI Search Engine.
    """
    
    def __init__(self, provider=None):
        self.provider = provider

    def search(
        self,
        query,
        user=None,
        limit=20,
    ):
        """
        Main search entry point.
        """
        # Start the clock to measure how fast this specific search runs
        timer = start_timer()

        query = normalize_text(query)

        corrected_query = self.correct_spelling(query)

        results = []

        results.extend(
            self.keyword_search(corrected_query)
        )

        results.extend(
            self.semantic_search(corrected_query)
        )

        results.extend(
            self.category_search(corrected_query)
        )

        results = remove_duplicate_items(results)

        results = self.rank_results(
            results,
            corrected_query,
        )

        # Cut the results to the requested limit
        results = results[:limit]

        # Log the search in the database if a user is logged in
        if user is not None:
            SearchQuery.objects.create(
                user=user,
                query=query,
                corrected_query=corrected_query,
                results_count=len(results),
                search_time=calculate_execution_time(timer),
            )

        return results

    # --------------------------------------------------
    # Keyword Search
    # --------------------------------------------------

    def keyword_search(
        self,
        query,
    ):
        """
        Standard database keyword search.
        """
        if not query:
            return []
        
        return list(
           Product.objects
           .filter(
              is_available=True,
           )
           .filter(
              Q(name__icontains=query)
              |  Q(description__icontains=query)
              |  Q(category__name__icontains=query)
           )
           .select_related("category")
           .distinct()
        )

    # --------------------------------------------------
    # Semantic Search
    # --------------------------------------------------

    def semantic_search(
        self,
        query,
        limit=20,
    ):
        """
        AI semantic search using product embeddings and cosine similarity.
        """
        if not query or not query.strip():
            return []

        query_vec = compute_text_embedding(query)
        if not any(query_vec):
            return []

        available_products = list(
            Product.objects.filter(
                is_available=True,
                stock__gt=0,
            ).select_related("category", "shop")[:200]
        )
        if not available_products:
            return []

        existing_embeddings = {
            emb.product_id: emb.vector
            for emb in ProductEmbedding.objects.filter(
                product_id__in=[p.id for p in available_products]
            )
        }

        scored: list[tuple[float, Product]] = []
        for product in available_products:
            vec = existing_embeddings.get(product.id)
            if vec is None:
                emb = ensure_product_embedding(product)
                vec = emb.vector
            score = cosine_similarity(query_vec, vec)
            if score > 0.05:
                scored.append((score, product))

        scored.sort(key=lambda item: item[0], reverse=True)
        return [product for _, product in scored[:limit]]

    # --------------------------------------------------
    # Category Search
    # --------------------------------------------------

    def category_search(
        self,
        query,
    ):
        """
        Search inside categories.
        """
        if not query:
            return []
        
        return list(
           Product.objects
           .filter(
              is_available=True,
              category__name__icontains=query,
           )
           .select_related("category")
           .distinct()
        )

    # --------------------------------------------------
    # Spell Correction
    # --------------------------------------------------

    def correct_spelling(self, query):
        """
        Correct spelling using AI provider.
        """
        if not query or self.provider is None:
            return query

        try:
            safe_query = sanitize_ai_input(query, max_length=200)
        except PromptInjectionError:
            return query

        try:
            result = self.provider.generate_json(
                PromptLibrary.PRODUCT_SEARCH.format(
                    query=safe_query
                ),
                system_instruction=(
                    "Return valid JSON only."
                ),
            )

            corrected = result.get(
                "corrected_search_terms"
            )

            if isinstance(
                corrected,
                str,
            ) and corrected.strip():
                return corrected.strip()

            keywords = result.get(
                "keywords",
                []
            )

            if isinstance(
                keywords,
                list
            ) and keywords:
                return " ".join(
                    str(x)
                    for x in keywords
                )

        except Exception:
            pass

        return query

    def detect_intent(
        self,
        query,
    ):
        """
        Detect user search intent.
        """
        return "product"

    # --------------------------------------------------
    # Ranking
    # --------------------------------------------------

    def rank_results(
        self,
        products,
        query,
    ):
        """
        Hybrid ranking combining keyword relevance, semantic similarity,
        stock availability, and customer rating.
        """
        if not products:
            return []

        norm_query = normalize_text(query or "")
        tokens = [t for t in norm_query.split() if len(t) > 1]
        query_vec = compute_text_embedding(norm_query) if norm_query else []

        product_ids = [p.id for p in products]
        embeddings = {
            emb.product_id: emb.vector
            for emb in ProductEmbedding.objects.filter(product_id__in=product_ids)
        }
        ratings = dict(
            Product.objects.filter(id__in=product_ids)
            .annotate(avg_rating=Avg("reviews__rating"))
            .values_list("id", "avg_rating")
        )

        scored: list[tuple[float, Product]] = []
        for product in products:
            score = 0.0
            name_lower = (product.name or "").lower()
            desc_lower = (product.description or "").lower()

            if norm_query and norm_query in name_lower:
                score += 3.0
            for tok in tokens:
                if tok in name_lower:
                    score += 1.2
                elif tok in desc_lower:
                    score += 0.4

            vec = embeddings.get(product.id)
            if vec and query_vec:
                score += cosine_similarity(query_vec, vec) * 2.5

            if getattr(product, "stock", 0) > 0:
                score += 0.5

            avg_rating = ratings.get(product.id)
            if avg_rating:
                score += float(avg_rating) * 0.2

            scored.append((score, product))

        scored.sort(key=lambda item: item[0], reverse=True)
        return [product for _, product in scored]

    def suggest_queries(
        self,
        prefix,
        limit=8,
    ):
        """
        Return intelligent search suggestions from real categories, products,
        and recent popular search queries.
        """
        cleaned = normalize_text(prefix or "")
        suggestions: list[str] = []
        seen: set[str] = set()

        def _add(val: str) -> None:
            v = val.strip()
            key = v.lower()
            if v and key not in seen and len(suggestions) < limit:
                seen.add(key)
                suggestions.append(v)

        if cleaned:
            for name in Category.objects.filter(
                name__icontains=cleaned
            ).values_list("name", flat=True)[:limit]:
                _add(name)

            for name in Product.objects.filter(
                is_available=True, name__icontains=cleaned
            ).values_list("name", flat=True)[:limit]:
                _add(name)

            for q in (
                SearchQuery.objects.filter(query__icontains=cleaned)
                .values_list("query", flat=True)
                .distinct()[:limit]
            ):
                _add(q)
        else:
            for name in Category.objects.values_list("name", flat=True)[:limit]:
                _add(name)

        return suggestions[:limit]

    # --------------------------------------------------
    # Filtering
    # --------------------------------------------------

    def filter_results(
        self,
        products,
        **filters,
    ):
        """
        Apply optional filters.
        """
        return products
