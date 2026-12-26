import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = buildPageMetadata({
  title: "Sign In",
  description: "Sign in to your ZemaMarket customer, seller, or admin account.",
  path: "/login",
});

export default function LoginPage() {
  return (
    <main className="marketplace-container flex flex-1 items-center justify-center py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign in to ZemaMarket</CardTitle>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}
