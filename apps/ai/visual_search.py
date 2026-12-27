"""
Visual product search module.

Validates uploaded product images, extracts visual descriptors (dominant color
profile, aspect ratio, and optional AI keywords), and ranks matching in-stock
catalog products without fabricating results.
"""

from __future__ import annotations

import io
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from PIL import Image, UnidentifiedImageError

from apps.products.models import Product
from .embeddings import compute_text_embedding, cosine_similarity, ensure_product_embedding
from .rag import serialize_verified_product_card

logger = logging.getLogger(__name__)

MAX_VISUAL_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


class VisualSearchValidationError(ValueError):
    """Raised when an uploaded image fails validation."""


@dataclass(frozen=True)
class VisualImageFeatures:
    width: int
    height: int
    aspect_ratio: float
    dominant_color_name: str
    rgb_mean: tuple[int, int, int]
    keywords: list[str]


def _classify_dominant_color(r: int, g: int, b: int) -> str:
    if max(r, g, b) < 55:
        return "black"
    if min(r, g, b) > 205:
        return "white"
    if abs(r - g) < 20 and abs(g - b) < 20:
        return "gray"
    if r >= g and r >= b:
        return "orange" if g > 120 else "red"
    if g >= r and g >= b:
        return "green"
    if b >= r and b >= g:
        return "blue"
    return "neutral"


def validate_uploaded_image(uploaded_file: Any) -> tuple[bytes, str]:
    """
    Validate file size, extension, and Pillow image integrity.
    Returns (raw_bytes, normalized_format).
    """
    if uploaded_file is None:
        raise VisualSearchValidationError("An image file is required.")

    filename = getattr(uploaded_file, "name", "") or ""
    ext = Path(filename).suffix.lower()
    if ext and ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise VisualSearchValidationError(
            "Unsupported image extension. Allowed: jpg, jpeg, png, webp."
        )

    size = getattr(uploaded_file, "size", None)
    if size is not None and size > MAX_VISUAL_IMAGE_BYTES:
        raise VisualSearchValidationError("Image size must not exceed 5 MB.")

    raw_bytes = uploaded_file.read()
    if not raw_bytes:
        raise VisualSearchValidationError("Uploaded image file is empty.")
    if len(raw_bytes) > MAX_VISUAL_IMAGE_BYTES:
        raise VisualSearchValidationError("Image size must not exceed 5 MB.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img_format = (img.format or "").upper()
            img.verify()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise VisualSearchValidationError("Invalid or corrupted image file.") from exc

    if img_format not in ALLOWED_IMAGE_FORMATS:
        raise VisualSearchValidationError(
            "Unsupported image format. Allowed: JPEG, PNG, WEBP."
        )

    return raw_bytes, img_format


def extract_visual_features(
    raw_bytes: bytes,
    hint_keywords: str = "",
) -> VisualImageFeatures:
    """
    Extract basic visual descriptors and merge optional user/vision keywords.
    """
    with Image.open(io.BytesIO(raw_bytes)) as img:
        rgb_img = img.convert("RGB")
        width, height = rgb_img.size
        thumb = rgb_img.resize((32, 32))
        pixels = list(thumb.getdata())

    count = max(len(pixels), 1)
    r_mean = sum(p[0] for p in pixels) // count
    g_mean = sum(p[1] for p in pixels) // count
    b_mean = sum(p[2] for p in pixels) // count
    color_name = _classify_dominant_color(r_mean, g_mean, b_mean)

    keywords = [color_name]
    if hint_keywords:
        for token in hint_keywords.strip().split():
            cleaned = token.strip().lower()
            if len(cleaned) >= 2 and cleaned not in keywords:
                keywords.append(cleaned)

    aspect = round(width / max(height, 1), 3)
    return VisualImageFeatures(
        width=width,
        height=height,
        aspect_ratio=aspect,
        dominant_color_name=color_name,
        rgb_mean=(r_mean, g_mean, b_mean),
        keywords=keywords,
    )


def search_similar_products_by_image(
    uploaded_file: Any,
    *,
    hint_query: str = "",
    limit: int = 8,
) -> dict[str, Any]:
    """
    Validate an uploaded image and rank visually/textually similar in-stock
    marketplace products.
    """
    raw_bytes, img_format = validate_uploaded_image(uploaded_file)
    features = extract_visual_features(raw_bytes, hint_keywords=hint_query)

    search_text = " ".join(features.keywords)
    query_vec = compute_text_embedding(search_text)

    candidates = list(
        Product.objects.filter(is_available=True, stock__gt=0)
        .select_related("category", "shop")[:150]
    )

    scored: list[tuple[float, Product]] = []
    for product in candidates:
        vec = ensure_product_embedding(product).vector
        score = cosine_similarity(query_vec, vec)
        haystack = f"{product.name} {product.description} {getattr(product.category, 'name', '')}".lower()

        if features.dominant_color_name in haystack:
            score += 0.25
        for kw in features.keywords:
            if kw != features.dominant_color_name and kw in haystack:
                score += 0.35
        if product.image:
            score += 0.05

        scored.append((score, product))

    scored.sort(key=lambda item: item[0], reverse=True)
    top_items = [
        {
            **serialize_verified_product_card(product),
            "similarityScore": round(float(score), 4),
        }
        for score, product in scored[:limit]
        if score > 0.01
    ]

    return {
        "format": img_format,
        "features": {
            "width": features.width,
            "height": features.height,
            "aspectRatio": features.aspect_ratio,
            "dominantColor": features.dominant_color_name,
            "keywords": features.keywords,
        },
        "results": top_items,
    }
