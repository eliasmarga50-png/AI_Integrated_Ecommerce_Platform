"""Product embedding generation, cosine similarity, and MongoDB Atlas Vector Search config."""

import hashlib
import math
import re

from apps.ai.models import ProductEmbedding
from apps.products.models import Product

EMBEDDING_DIMENSIONS = 64

ATLAS_VECTOR_SEARCH_CONFIG = {
    "collection": "products",
    "index_name": "idx_products_vector_embedding",
    "path": "embedding",
    "numDimensions": EMBEDDING_DIMENSIONS,
    "similarity": "cosine",
    "note": (
        "Atlas Vector Search ($vectorSearch) requires MongoDB Atlas M10+ or Atlas Search "
        "enabled; local/SQLite mode uses cosine similarity over ProductEmbedding vectors."
    ),
}


def tokenize_text(text: str) -> list[str]:
    """Extract normalized lowercase tokens from product text."""
    return [t for t in re.findall(r"[a-z0-9]+", (text or "").lower()) if len(t) >= 2]


def compute_text_embedding(text: str, dims: int = EMBEDDING_DIMENSIONS) -> list[float]:
    """Compute a deterministic L2-normalized feature-hashed embedding vector."""
    vec = [0.0] * dims
    tokens = tokenize_text(text)
    if not tokens:
        return vec

    for token in tokens:
        digest = hashlib.sha256(token.encode("utf-8")).digest()
        bucket = int.from_bytes(digest[:4], "big") % dims
        sign = 1.0 if (digest[4] % 2 == 0) else -1.0
        vec[bucket] += sign

        # Add character trigram features for fuzzy/morphological similarity
        for i in range(max(0, len(token) - 2)):
            trigram = token[i : i + 3]
            tri_digest = hashlib.sha256(trigram.encode("utf-8")).digest()
            tri_bucket = int.from_bytes(tri_digest[:4], "big") % dims
            vec[tri_bucket] += 0.35

    norm = math.sqrt(sum(v * v for v in vec))
    if norm == 0.0:
        return vec
    return [round(v / norm, 6) for v in vec]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    """Compute cosine similarity between two equal-length embedding vectors."""
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def ensure_product_embedding(product: Product) -> ProductEmbedding:
    """Create or update the stored embedding for a Product."""
    cat_name = product.category.name if product.category else ""
    shop_name = product.shop.name if product.shop else ""
    source = f"{product.name} {cat_name} {shop_name} {product.description}".strip()
    vector = compute_text_embedding(source)
    keywords = sorted(set(tokenize_text(source)))[:25]

    obj, _ = ProductEmbedding.objects.update_or_create(
        product=product,
        defaults={
            "vector": vector,
            "keywords": keywords,
            "source_text": source[:1000],
        },
    )
    return obj
