import { Suspense } from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { RegistrationForm } from "@/components/auth/registration-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = buildPageMetadata({
  title: "Create Account",
  description: "Register as a customer or seller on ZemaMarket.",
  path: "/register",
});

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const sp = await searchParams;
  const defaultRole = sp.role === "seller" ? "seller" : "customer";
  return <RegistrationForm defaultRole={defaultRole} />;
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  return (
    <main className="marketplace-container flex flex-1 items-center justify-center py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Create your ZemaMarket account</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-surface-muted" />}>
            <RegisterContent searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
