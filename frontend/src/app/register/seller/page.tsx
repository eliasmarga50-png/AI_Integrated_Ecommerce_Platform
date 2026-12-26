import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { RegistrationForm } from "@/components/auth/registration-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = buildPageMetadata({
  title: "Seller Registration",
  description: "Register a verified seller account and launch your ZemaMarket storefront.",
  path: "/register/seller",
});

export default function SellerRegisterPage() {
  return (
    <main className="marketplace-container flex flex-1 items-center justify-center py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Register as a ZemaMarket Seller</CardTitle>
        </CardHeader>
        <CardContent>
          <RegistrationForm defaultRole="seller" />
        </CardContent>
      </Card>
    </main>
  );
}
