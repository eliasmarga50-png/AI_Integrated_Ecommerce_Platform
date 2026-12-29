import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ErrorState } from "@/components/feedback/error-state";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

describe("Accessibility & Release Smoke Checks", () => {
  it("renders accessible error state with retry action", () => {
    render(<ErrorState message="Network timeout" onRetry={() => {}} />);
    expect(screen.getByText("Network timeout")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("renders keyboard-focusable language selector with accessible label", () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>,
    );
    const select = screen.getByLabelText(/select marketplace language/i);
    expect(select).toBeEnabled();
    expect(select.tagName).toBe("SELECT");
  });
});
