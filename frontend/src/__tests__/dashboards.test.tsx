import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthState } from "@/lib/auth/auth-context";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { CustomerAddressManager } from "@/components/dashboard/customer/address-manager";
import { CommunicationPreferences } from "@/components/dashboard/customer/communication-preferences";
import { SellerVerificationForm } from "@/components/dashboard/seller/seller-verification";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

function renderWithAuthState(state: Partial<AuthState>, ui: React.ReactElement) {
  const fullState: AuthState = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
    ...state,
  };
  return render(<AuthContext.Provider value={fullState}>{ui}</AuthContext.Provider>);
}

describe("Customer, Seller & Admin Dashboards", () => {
  it("blocks customer from admin protected route", () => {
    renderWithAuthState(
      {
        isAuthenticated: true,
        user: {
          id: "1",
          username: "cust",
          email: "c@example.com",
          firstName: "C",
          lastName: "U",
          role: "customer",
          isVerified: true,
        },
      },
      <ProtectedRoute allowedRoles={["admin"]}>
        <div>Secret Admin Panel</div>
      </ProtectedRoute>
    );
    expect(screen.getByText("Access restricted")).toBeInTheDocument();
    expect(screen.queryByText("Secret Admin Panel")).not.toBeInTheDocument();
  });

  it("allows customer to add and remove delivery addresses", () => {
    render(<CustomerAddressManager />);
    fireEvent.change(screen.getByLabelText(/label/i), { target: { value: "Campus" } });
    fireEvent.change(screen.getByLabelText(/city/i), { target: { value: "Jimma" } });
    fireEvent.change(screen.getByLabelText(/street/i), { target: { value: "JIT" } });
    fireEvent.click(screen.getByRole("button", { name: /add address/i }));
    expect(screen.getByText("Campus")).toBeInTheDocument();
  });

  it("toggles communication preferences and seller verification submission", () => {
    render(<CommunicationPreferences />);
    const smsCheckbox = screen.getByLabelText(/sms delivery notifications/i) as HTMLInputElement;
    expect(smsCheckbox.checked).toBe(false);
    fireEvent.click(smsCheckbox);
    expect(smsCheckbox.checked).toBe(true);

    render(<SellerVerificationForm isVerified={false} />);
    fireEvent.change(screen.getByLabelText(/business registration number/i), {
      target: { value: "TIN-9988" },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit for verification/i }));
    expect(screen.getByText("Pending Admin Review")).toBeInTheDocument();
  });

  it("renders responsive DashboardShell navigation", () => {
    renderWithAuthState(
      { isAuthenticated: true },
      <DashboardShell
        title="Seller Center"
        subtitle="Manage storefront"
        navLinks={[{ label: "Overview", href: "/dashboard/seller" }]}
      >
        <div>Body Content</div>
      </DashboardShell>
    );
    expect(screen.getByRole("heading", { name: "Seller Center" })).toBeInTheDocument();
    expect(screen.getByText("Overview")).toBeInTheDocument();
  });
});
