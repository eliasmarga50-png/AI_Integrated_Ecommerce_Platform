

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.shortcuts import render

from apps.products.models import Product, Category
from apps.accounts.api_views import (
    AccountVerifyAPIView,
    LoginAPIView,
    LogoutAPIView,
    MeAPIView,
    PasswordRecoveryAPIView,
    RegisterAPIView,
)
from apps.accounts.health_views import HealthCheckAPIView
from apps.ai.api_views import (
    AIChatAPIView,
    AIChatHistoryAPIView,
    AIProductSummaryAPIView,
    AIRecommendationsAPIView,
    AISearchAPIView,
    AIVisualSearchAPIView,
)
from apps.ai.phase10_api_views import (
    AdminAnalyticsAPIView,
    AdminAnalyticsExportCSVAPIView,
    AdminModerationDecisionAPIView,
    AdminModerationQueueAPIView,
    SellerInsightsAPIView,
    SellerListingAssistAPIView,
)
from apps.engagement.community_views import (
    ProductQuestionAnswerAPIView,
    ProductQuestionListCreateAPIView,
    ReviewHelpfulVoteAPIView,
    SellerReviewResponseAPIView,
    ShopFollowAPIView,
    WishlistAPIView,
)
from apps.engagement.promotions_views import (
    CouponListCreateAPIView,
    CouponRedeemAPIView,
    FlashSaleClaimAPIView,
    LoyaltySummaryAndRedeemAPIView,
    PromotionsListCreateAPIView,
    ReferralAPIView,
)
from apps.engagement.support_views import (
    NotificationListAndReadAPIView,
    NotificationPreferencesAPIView,
    ProductAlertWatchAPIView,
    SupportTicketListCreateAPIView,
    SupportTicketMessageAPIView,
    UserLocalizationAndConsentAPIView,
)
from apps.cart.api_views import (
    CartAddAPIView,
    CartClearAPIView,
    CartDetailAPIView,
    CartRemoveAPIView,
    CartSyncAPIView,
    CartUpdateAPIView,
    CouponPreviewAPIView,
)
from apps.orders.api_views import (
    CheckoutAPIView,
    OrderCancelAPIView,
    OrderDetailAPIView,
    OrderReceiptAPIView,
    OrderRequestAPIView,
    SellerFulfillmentUpdateAPIView,
)
from apps.orders.delivery_api_views import (
    DeliveryQuoteAPIView,
    SellerDeliveryAssignAPIView,
)
from apps.payments.api_views import (
    AdminPaymentOversightAPIView,
    AdminRefundAPIView,
    PaymentListAndInitiateAPIView,
    PaymentVerifyAPIView,
    SellerPayoutLedgerAPIView,
)
from apps.dashboard.api_views import (
    AdminCategoryCreateAPIView,
    AdminDashboardAPIView,
    AdminProductModerateAPIView,
    AdminSellerVerifyAPIView,
    CustomerDashboardAPIView,
    CustomerOrderDetailAPIView,
    SellerDashboardAPIView,
    SellerProductDetailAPIView,
    SellerProductsAPIView,
    SellerShopAPIView,
)
from apps.products.api_views import (
    CategoryListAPIView,
    HomepageAPIView,
    ProductCatalogAPIView,
    ProductDetailAPIView,
    SearchSuggestionsAPIView,
    ShopDetailAPIView,
    ShopListAPIView,
)
from apps.shops.models import Shop


# ========================================================
# VIEWS
# ========================================================

def home(request):
    """
    Renders the public homepage with featured products, 
    categories, and active shops.
    """
    products = (
        Product.objects
        .filter(is_available=True)
        .select_related("category", "shop")
        .order_by("-created_at")[:8]
    )

    categories = Category.objects.all()[:8]

    shops = (
        Shop.objects
        .filter(is_active=True)
        .select_related("owner")
        .order_by("-created_at")[:6]
    )

    return render(
        request,
        "public/home.html",
        {
            "featured_products": products,
            "categories": categories,
            "featured_shops": shops,
        },
    )


# ========================================================
# URL CONFIGURATION
# ========================================================

urlpatterns = [
    # ADMIN
    path(
        "admin/",
        admin.site.urls,
    ),

    # ACCOUNTS
    path(
        "accounts/",
        include("apps.accounts.urls"),
    ),

    # PRODUCTS
    path(
        "products/",
        include("apps.products.urls"),
    ),

    # SHOPS
    path(
        "shops/",
        include("apps.shops.urls"),
    ),

    # CART
    path(
        "cart/",
        include("apps.cart.urls"),
    ),

    # ORDERS
    path(
        "orders/",
        include("apps.orders.urls"),
    ),

    # PAYMENTS
    path(
        "payments/",
        include("apps.payments.urls"),
    ),

    # REVIEWS
    path(
        "reviews/",
        include("apps.reviews.urls"),
    ),
    
    # DASHBOARD
    path(
        "dashboard/",
        include("apps.dashboard.urls"),
    ),

    # AI
    path(
        "ai/",
        include("apps.ai.urls"),
    ),

    # API v1
    path("api/v1/health/", HealthCheckAPIView.as_view(), name="api-health"),
    path("api/v1/auth/register/", RegisterAPIView.as_view(), name="api-auth-register"),
    path("api/v1/auth/login/", LoginAPIView.as_view(), name="api-auth-login"),
    path("api/v1/auth/logout/", LogoutAPIView.as_view(), name="api-auth-logout"),
    path("api/v1/auth/me/", MeAPIView.as_view(), name="api-auth-me"),
    path("api/v1/auth/verify/", AccountVerifyAPIView.as_view(), name="api-auth-verify"),
    path("api/v1/auth/password-recovery/", PasswordRecoveryAPIView.as_view(), name="api-auth-recovery"),
    path("api/v1/dashboard/customer/", CustomerDashboardAPIView.as_view(), name="api-customer-dashboard"),
    path("api/v1/dashboard/customer/orders/<str:order_number>/", CustomerOrderDetailAPIView.as_view(), name="api-customer-order-detail"),
    path("api/v1/dashboard/seller/", SellerDashboardAPIView.as_view(), name="api-seller-dashboard"),
    path("api/v1/dashboard/seller/shop/", SellerShopAPIView.as_view(), name="api-seller-shop"),
    path("api/v1/dashboard/seller/products/", SellerProductsAPIView.as_view(), name="api-seller-products"),
    path("api/v1/dashboard/seller/products/<slug:slug>/", SellerProductDetailAPIView.as_view(), name="api-seller-product-detail"),
    path("api/v1/dashboard/admin/", AdminDashboardAPIView.as_view(), name="api-admin-dashboard"),
    path("api/v1/dashboard/admin/sellers/<str:user_id>/verify/", AdminSellerVerifyAPIView.as_view(), name="api-admin-verify-seller"),
    path("api/v1/dashboard/admin/products/<slug:slug>/moderate/", AdminProductModerateAPIView.as_view(), name="api-admin-moderate-product"),
    path("api/v1/dashboard/admin/categories/", AdminCategoryCreateAPIView.as_view(), name="api-admin-create-category"),
    path("api/v1/cart/", CartDetailAPIView.as_view(), name="api-cart-detail"),
    path("api/v1/cart/add/", CartAddAPIView.as_view(), name="api-cart-add"),
    path("api/v1/cart/update/", CartUpdateAPIView.as_view(), name="api-cart-update"),
    path("api/v1/cart/remove/", CartRemoveAPIView.as_view(), name="api-cart-remove"),
    path("api/v1/cart/clear/", CartClearAPIView.as_view(), name="api-cart-clear"),
    path("api/v1/cart/sync/", CartSyncAPIView.as_view(), name="api-cart-sync"),
    path("api/v1/cart/coupon-preview/", CouponPreviewAPIView.as_view(), name="api-cart-coupon-preview"),
    path("api/v1/orders/checkout/", CheckoutAPIView.as_view(), name="api-orders-checkout"),
    path("api/v1/orders/<str:order_number>/", OrderDetailAPIView.as_view(), name="api-orders-detail"),
    path("api/v1/orders/<str:order_number>/cancel/", OrderCancelAPIView.as_view(), name="api-orders-cancel"),
    path("api/v1/orders/<str:order_number>/request/", OrderRequestAPIView.as_view(), name="api-orders-request"),
    path("api/v1/orders/<str:order_number>/fulfillment/", SellerFulfillmentUpdateAPIView.as_view(), name="api-orders-fulfillment"),
    path("api/v1/orders/<str:order_number>/receipt/", OrderReceiptAPIView.as_view(), name="api-orders-receipt"),
    path("api/v1/delivery/quote/", DeliveryQuoteAPIView.as_view(), name="api-delivery-quote"),
    path("api/v1/delivery/<str:order_number>/assign/", SellerDeliveryAssignAPIView.as_view(), name="api-delivery-assign"),
    path("api/v1/payments/", PaymentListAndInitiateAPIView.as_view(), name="api-payments"),
    path("api/v1/payments/<str:transaction_reference>/verify/", PaymentVerifyAPIView.as_view(), name="api-payments-verify"),
    path("api/v1/payments/admin/oversight/", AdminPaymentOversightAPIView.as_view(), name="api-payments-admin-oversight"),
    path("api/v1/payments/admin/<str:transaction_reference>/refund/", AdminRefundAPIView.as_view(), name="api-payments-admin-refund"),
    path("api/v1/payments/seller/payouts/", SellerPayoutLedgerAPIView.as_view(), name="api-payments-seller-payouts"),
    path(
        "api/v1/homepage/",
        HomepageAPIView.as_view(),
        name="api-homepage",
    ),
    path(
        "api/v1/products/",
        ProductCatalogAPIView.as_view(),
        name="api-products",
    ),
    path(
        "api/v1/products/<slug:slug>/",
        ProductDetailAPIView.as_view(),
        name="api-product-detail",
    ),
    path(
        "api/v1/search/suggestions/",
        SearchSuggestionsAPIView.as_view(),
        name="api-search-suggestions",
    ),
    path(
        "api/v1/categories/",
        CategoryListAPIView.as_view(),
        name="api-categories",
    ),
    path(
        "api/v1/shops/",
        ShopListAPIView.as_view(),
        name="api-shops",
    ),
    path(
        "api/v1/shops/<slug:slug>/",
        ShopDetailAPIView.as_view(),
        name="api-shop-detail",
    ),
    path("api/v1/ai/chat/", AIChatAPIView.as_view(), name="api-ai-chat"),
    path("api/v1/ai/chat/history/", AIChatHistoryAPIView.as_view(), name="api-ai-chat-history"),
    path("api/v1/ai/search/", AISearchAPIView.as_view(), name="api-ai-search"),
    path("api/v1/ai/recommendations/", AIRecommendationsAPIView.as_view(), name="api-ai-recommendations"),
    path("api/v1/ai/visual-search/", AIVisualSearchAPIView.as_view(), name="api-ai-visual-search"),
    path("api/v1/ai/summary/<slug:slug>/", AIProductSummaryAPIView.as_view(), name="api-ai-summary"),
    path("api/v1/ai/seller/listing-assist/", SellerListingAssistAPIView.as_view(), name="api-ai-seller-listing-assist"),
    path("api/v1/ai/seller/insights/", SellerInsightsAPIView.as_view(), name="api-ai-seller-insights"),
    path("api/v1/ai/admin/analytics/", AdminAnalyticsAPIView.as_view(), name="api-ai-admin-analytics"),
    path("api/v1/ai/admin/analytics/export/", AdminAnalyticsExportCSVAPIView.as_view(), name="api-ai-admin-analytics-export"),
    path("api/v1/ai/admin/moderation/", AdminModerationQueueAPIView.as_view(), name="api-ai-admin-moderation"),
    path("api/v1/ai/admin/moderation/<int:product_id>/decision/", AdminModerationDecisionAPIView.as_view(), name="api-ai-admin-moderation-decision"),
    path("api/v1/wishlist/", WishlistAPIView.as_view(), name="api-wishlist"),
    path("api/v1/shops/<slug:slug>/follow/", ShopFollowAPIView.as_view(), name="api-shop-follow"),
    path("api/v1/products/<slug:slug>/questions/", ProductQuestionListCreateAPIView.as_view(), name="api-product-questions"),
    path("api/v1/questions/<int:question_id>/answer/", ProductQuestionAnswerAPIView.as_view(), name="api-question-answer"),
    path("api/v1/reviews/<int:review_id>/helpful/", ReviewHelpfulVoteAPIView.as_view(), name="api-review-helpful"),
    path("api/v1/reviews/<int:review_id>/seller-response/", SellerReviewResponseAPIView.as_view(), name="api-review-seller-response"),
    path("api/v1/coupons/", CouponListCreateAPIView.as_view(), name="api-coupons"),
    path("api/v1/coupons/redeem/", CouponRedeemAPIView.as_view(), name="api-coupons-redeem"),
    path("api/v1/promotions/", PromotionsListCreateAPIView.as_view(), name="api-promotions"),
    path("api/v1/promotions/flash/<int:flash_item_id>/claim/", FlashSaleClaimAPIView.as_view(), name="api-flash-claim"),
    path("api/v1/loyalty/", LoyaltySummaryAndRedeemAPIView.as_view(), name="api-loyalty"),
    path("api/v1/referrals/", ReferralAPIView.as_view(), name="api-referrals"),
    path("api/v1/notifications/", NotificationListAndReadAPIView.as_view(), name="api-notifications"),
    path("api/v1/notifications/preferences/", NotificationPreferencesAPIView.as_view(), name="api-notifications-preferences"),
    path("api/v1/alerts/watch/", ProductAlertWatchAPIView.as_view(), name="api-alerts-watch"),
    path("api/v1/preferences/", UserLocalizationAndConsentAPIView.as_view(), name="api-user-preferences"),
    path("api/v1/support/tickets/", SupportTicketListCreateAPIView.as_view(), name="api-support-tickets"),
    path("api/v1/support/tickets/<int:ticket_id>/messages/", SupportTicketMessageAPIView.as_view(), name="api-support-ticket-messages"),

    # HOME
    path(
        "",
        home,
        name="home",
    ),
]


# ============================================================
# DEVELOPMENT MEDIA SERVING
# ============================================================

if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )
