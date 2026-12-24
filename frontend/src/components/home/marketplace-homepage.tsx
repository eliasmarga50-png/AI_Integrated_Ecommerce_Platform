"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchHomepageData, type HomepagePayload } from "@/lib/api/homepage";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { GlobalHeader } from "@/components/layout/global-header";
import { MarketplaceLogo } from "@/components/layout/marketplace-logo";
import { DeliveryLocationSelector } from "@/components/layout/delivery-location-selector";
import { GlobalSearchBar } from "@/components/layout/global-search-bar";
import { AiSearchEntry } from "@/components/layout/ai-search-entry";
import { AccountNavigation } from "@/components/navigation/account-nav";
import { OrderNavigation } from "@/components/navigation/order-nav";
import { WishlistNavigation } from "@/components/navigation/wishlist-nav";
import { CartNavigation } from "@/components/navigation/cart-nav";
import { MobileNavDrawer } from "@/components/navigation/mobile-nav-drawer";
import { CategoryNavigation } from "@/components/navigation/category-nav";
import { HeroSection } from "@/components/home/hero-section";
import { PromoCampaignSection } from "@/components/home/promo-campaign-section";
import { DynamicCategoryCards } from "@/components/home/dynamic-category-cards";
import { FeaturedProductsSection } from "@/components/home/featured-products-section";
import { TrendingProductsSection } from "@/components/home/trending-products-section";
import { BestSellingProductsSection } from "@/components/home/best-selling-section";
import { NewArrivalsSection } from "@/components/home/new-arrivals-section";
import { PersonalizedRecommendationsSection } from "@/components/home/personalized-recommendations-section";
import { NearbyProductsSection } from "@/components/home/nearby-products-section";
import { FeaturedSellerSection } from "@/components/home/featured-sellers-section";
import { VerifiedSellerHighlights } from "@/components/home/verified-seller-highlights";
import { FlashDealSection } from "@/components/home/flash-deals-section";
import { DynamicPromoBanners } from "@/components/home/dynamic-promo-banners";
import { RecentlyViewedSection } from "@/components/home/recently-viewed-section";
import { HomepageLoadingState } from "@/components/home/homepage-loading-state";
import { HomepageEmptyState } from "@/components/home/homepage-empty-state";
import { HomepageErrorState } from "@/components/home/homepage-error-state";
import { MarketplaceFooter } from "@/components/layout/marketplace-footer";

export interface MarketplaceHomepageProps {
  initialData?: HomepagePayload | null;
}

export function MarketplaceHomepage({ initialData = null }: MarketplaceHomepageProps) {
  const [data, setData] = useState<HomepagePayload | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [deliveryCity, setDeliveryCity] = useState("Jimma, Oromia");

  const loadHomepage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchHomepageData();
      setData(payload);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialData) return;
    let active = true;
    fetchHomepageData()
      .then((payload) => {
        if (active) setData(payload);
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
  }, [initialData]);

  const categories = data?.categories ?? [];
  const hasAnyCatalogData =
    Boolean(data) &&
    ((data?.featuredProducts.length ?? 0) > 0 ||
      (data?.categories.length ?? 0) > 0 ||
      (data?.featuredShops.length ?? 0) > 0);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <GlobalHeader
        mobileNavSlot={<MobileNavDrawer categories={categories} />}
        logoSlot={<MarketplaceLogo />}
        locationSlot={<DeliveryLocationSelector value={deliveryCity} onChange={setDeliveryCity} />}
        searchSlot={<GlobalSearchBar />}
        aiSearchSlot={<AiSearchEntry />}
        actionsSlot={
          <>
            <OrderNavigation />
            <WishlistNavigation />
            <AccountNavigation />
            <CartNavigation itemCount={data?.cartCount ?? 0} />
          </>
        }
        categoryBarSlot={<CategoryNavigation categories={categories} />}
      />

      <main className="flex-1">
        <p className="sr-only" aria-live="polite">
          Delivery location set to {deliveryCity}
        </p>
        {loading ? (
          <HomepageLoadingState />
        ) : error ? (
          <HomepageErrorState message={error} onRetry={() => void loadHomepage()} />
        ) : !hasAnyCatalogData ? (
          <div className="marketplace-container space-y-8 py-6">
            <HeroSection productCount={0} shopCount={0} />
            <PromoCampaignSection />
            <HomepageEmptyState />
          </div>
        ) : (
          <div className="marketplace-container space-y-10 py-6">
            <HeroSection
              productCount={data?.stats.productCount}
              shopCount={data?.stats.shopCount}
            />
            <PromoCampaignSection />
            <DynamicCategoryCards categories={categories} />
            <FlashDealSection products={data?.featuredProducts ?? []} />
            <FeaturedProductsSection products={data?.featuredProducts ?? []} />
            <DynamicPromoBanners banners={data?.banners ?? []} />
            <TrendingProductsSection products={data?.trendingProducts ?? []} />
            <BestSellingProductsSection products={data?.bestSellingProducts ?? []} />
            <NewArrivalsSection products={data?.newArrivals ?? []} />
            <PersonalizedRecommendationsSection products={data?.trendingProducts ?? []} />
            <NearbyProductsSection
              products={data?.featuredProducts ?? []}
              locationLabel={deliveryCity}
            />
            <VerifiedSellerHighlights shops={data?.featuredShops ?? []} />
            <FeaturedSellerSection shops={data?.featuredShops ?? []} />
            <RecentlyViewedSection />
          </div>
        )}
      </main>

      <MarketplaceFooter />
    </div>
  );
}
