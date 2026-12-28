"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ProductDetail } from "@/types";
import { fetchProductDetail } from "@/lib/api/catalog";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { ImageGallery } from "@/components/marketplace/image-gallery";
import { ProductPriceDisplay } from "@/components/catalog/product-price-display";
import { ProductDiscountBadge } from "@/components/catalog/product-discount-badge";
import { StockAvailabilityBadge } from "@/components/catalog/stock-availability-badge";
import { ProductRatingSummary } from "@/components/catalog/product-rating-summary";
import { SellerIdentity } from "@/components/catalog/seller-identity";
import { SellerVerificationBadge } from "@/components/catalog/seller-verification-badge";
import { VariationSelector } from "@/components/product-detail/variation-selector";
import { ProductPurchaseActions } from "@/components/product-detail/product-purchase-actions";
import { DeliveryInformation } from "@/components/product-detail/delivery-information";
import { SellerStorefrontCard } from "@/components/product-detail/seller-storefront-card";
import { ProductSpecifications } from "@/components/product-detail/product-specifications";
import { ProductReviewsAndQA } from "@/components/product-detail/product-reviews-qa";
import { RelatedProductsSection } from "@/components/product-detail/related-products-section";
import { ProductShareButton } from "@/components/product-detail/product-share-button";
import { ProductAiSummary } from "@/components/ai/product-ai-summary";
import { RecommendationsStrip } from "@/components/ai/recommendations-strip";
import { ProductQaSection } from "@/components/engagement/product-qa-section";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export interface ProductDetailViewProps {
  slug: string;
  initialProduct?: ProductDetail | null;
}

export function ProductDetailView({ slug, initialProduct = null }: ProductDetailViewProps) {
  const [product, setProduct] = useState<ProductDetail | null>(initialProduct);
  const [selectedSku, setSelectedSku] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialProduct) return;
    let active = true;
    fetchProductDetail(slug)
      .then((res) => {
        if (active) setProduct(res);
      })
      .catch((err) => {
        if (active) setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, initialProduct]);

  if (loading) {
    return (
      <div className="marketplace-container py-8 grid gap-8 md:grid-cols-2" aria-busy="true">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="marketplace-container py-10">
        <ErrorState title="Product not found" message={error ?? "Unable to load product."} />
      </div>
    );
  }

  return (
    <main className="marketplace-container py-8 space-y-10">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground flex items-center gap-1.5">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        <Link href={`/categories/${product.category.slug}`} className="hover:text-primary">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <ImageGallery images={product.images} productName={product.name} />

        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SellerIdentity shop={product.shop} />
              {product.shop ? <SellerVerificationBadge isVerified={product.shop.isVerified} /> : null}
            </div>
            <ProductShareButton title={product.name} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{product.name}</h1>
          <ProductRatingSummary
            averageRating={product.averageRating}
            reviewCount={product.reviewCount}
          />

          <div className="space-y-1 rounded-xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ProductPriceDisplay price={product.price} currency={product.currency} size="lg" />
              <StockAvailabilityBadge stock={product.stock} isAvailable={product.isAvailable} />
            </div>
            <ProductDiscountBadge
              price={product.price}
              originalPrice={product.originalPrice}
              currency={product.currency}
            />
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>

          <VariationSelector
            variations={product.variations}
            selectedSku={selectedSku ?? product.variations?.[0]?.sku}
            onSelect={setSelectedSku}
          />

          <ProductPurchaseActions
            productName={product.name}
            stock={product.stock}
            isAvailable={product.isAvailable}
          />

          <DeliveryInformation locationCity={product.shop?.locationCity} />
          <SellerStorefrontCard shop={product.shop} />
        </div>
      </div>

      <ProductAiSummary slug={product.slug} />

      <ProductSpecifications
        attributes={product.attributes}
        brand={product.brand}
        categoryName={product.category.name}
      />

      <ProductReviewsAndQA
        reviews={product.reviews}
        averageRating={product.averageRating}
        reviewCount={product.reviewCount}
      />

      <ProductQaSection slug={product.slug} />

      <RecommendationsStrip
        productSlug={product.slug}
        title="AI-Recommended Alternatives"
        limit={4}
      />

      <RelatedProductsSection
        products={product.relatedProducts}
        categorySlug={product.category.slug}
      />
    </main>
  );
}
