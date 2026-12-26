import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PaymentInitiator } from "@/components/payments/payment-initiator";
import { SellerDeliveryManager } from "@/components/dashboard/seller/delivery-manager";

describe("Phase 8 — Payment & Delivery UI", () => {
  it("selects payment gateway between Chapa and Telebirr", () => {
    render(<PaymentInitiator orderNumber="ORD-P8-1" orderStatus="pending" />);
    const telebirrRadio = screen.getByRole("radio", { name: /telebirr direct/i });
    fireEvent.click(telebirrRadio);
    expect(telebirrRadio).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: /pay with telebirr direct/i })).toBeInTheDocument();
  });

  it("hides payment initiator for cancelled orders", () => {
    const { container } = render(
      <PaymentInitiator orderNumber="ORD-P8-2" orderStatus="cancelled" />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders manual delivery courier assignment form for sellers", () => {
    render(<SellerDeliveryManager orderNumbers={["ORD-P8-1"]} onAssigned={vi.fn()} />);
    expect(screen.getByLabelText(/courier name/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /update delivery/i })).toBeInTheDocument();
  });
});
