import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth/auth-context";
import { CartProvider } from "@/lib/cart/cart-context";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ZemaMarket — AI-Assisted Multi-Vendor Marketplace",
    template: "%s | ZemaMarket",
  },
  description:
    "Discover verified local and global sellers, intelligent search, and seamless multi-vendor shopping.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <div id="main-content" className="flex-1 flex flex-col">
          <I18nProvider>
            <AuthProvider>
              <CartProvider>{children}</CartProvider>
            </AuthProvider>
          </I18nProvider>
        </div>
      </body>
    </html>
  );
}
