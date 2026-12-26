import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SellerCartGroupCard } from "@/components/cart/seller-cart-group";
import { StalePriceAlertBanner } from "@/components/cart/stale-price-alert";
import { DeliveryMethodSelector } from "@/components/checkout/delivery-method-selector";
import { OrderTrackingTimeline } from "@/components/orders/order-tracking-timeline";
import { OrderReceiptCard } from "@/components/orders/order-receipt";
import type { FullOrderPayload, SellerCartGroup } from "@/types";

const SAMPLE_GROUP: SellerCartGroup = {
  shopId: "s1",
  shopName: "Oromia Roasters",
  shopSlug: "oromia-roasters",
  subtotal: 900,
  items: [
    {
      id: "ci-1",
      productId: "p1",
      productSlug: "yirgacheffe",
      productName: "Yirgacheffe 1kg",
      unitPrice: 450,
      previousPrice: 400,
      priceChanged: true,
      quantity: 2,
      variantSku: "YRG-1KG",
      stock: 5,
      isAvailable: true,
      subtotal: 900,
    },
  ],
};

const SAMPLE_ORDER: FullOrderPayload = {
  id: "o1",
  orderNumber: "ORD-20261226-0001",
  status: "shipped",
  deliveryMethod: "standard",
  couponCode: "WELCOME10",
  subtotalAmount: 900,
  discountAmount: 90,
  deliveryFee: 50,
  taxAmount: 121.5,
  totalAmount: 981.5,
  currency: "ETB",
  shippingAddress: "Ginjo Guduru",
  shippingCity: "Jimma",
  shippingPhone: "+251911000000",
  createdAt: "2026-12-26T10:00:00Z",
  updatedAt: "2026-12-26T10:05:00Z",
  items: [],
  fulfillmentGroups: [
    {
      id: "fg1",
      shopId: "s1",
      shopName: "Oromia Roasters",
      status: "dispatched",
      subtotalAmount: 900,
      deliveryFee: 50,
      trackingCode: "TRK-991",
      updatedAt: "2026-12-26T10:05:00Z",
    },
  ],
  requests: [],
};

describe("Phase 7 — Cart, Checkout & Multi-Vendor Orders", () => {
  it("renders seller cart group, stale price alert, and quantity controls", () => {
    const onQty = vi.fn();
    render(
      <>
        <StalePriceAlertBanner
          alerts={[
            {
              productId: "p1",
              productName: "Yirgacheffe 1kg",
              previousPrice: 400,
              currentPrice: 450,
            },
          ]}
        />
        <SellerCartGroupCard
          group={SAMPLE_GROUP}
          onUpdateQuantity={onQty}
          onSaveForLater={vi.fn()}
          onRemove={vi.fn()}
        />
      </>
    );
    expect(screen.getByText(/Price updates detected/i)).toBeInTheDocument();
    expect(screen.getByText("Oromia Roasters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /increase quantity of yirgacheffe 1kg/i }));
    expect(onQty).toHaveBeenCalledWith("p1", 3);
  });

  it("switches delivery method in checkout selector", () => {
    const onChange = vi.fn();
    render(<DeliveryMethodSelector value="standard" onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: /express priority delivery/i }));
    expect(onChange).toHaveBeenCalledWith("express");
  });

  it("renders multi-vendor order tracking timeline and receipt breakdown", () => {
    render(
      <>
        <OrderTrackingTimeline
          status={SAMPLE_ORDER.status}
          fulfillmentGroups={SAMPLE_ORDER.fulfillmentGroups}
        />
        <OrderReceiptCard order={SAMPLE_ORDER} />
      </>
    );
    expect(screen.getByText("Tracking: TRK-991")).toBeInTheDocument();
    expect(screen.getByText("ETB 981.50")).toBeInTheDocument();
    expect(screen.getByText("Discount (WELCOME10)")).toBeInTheDocument();
  });
});
