"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      if (user.role === "admin") {
        router.push("/dashboard/admin");
      } else if (user.role === "seller") {
        router.push("/dashboard/seller");
      } else {
        router.push("/dashboard/customer");
      }
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      {error ? <NotificationBanner variant="error" title="Sign in failed" message={error} /> : null}

      <FormField id="login-identifier" label="Username or Email" required>
        <Input
          id="login-identifier"
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />
      </FormField>

      <FormField id="login-password" label="Password" required>
        <Input
          id="login-password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </FormField>

      <div className="flex items-center justify-end">
        <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
          Forgot password?
        </Link>
      </div>

      <Button type="submit" isLoading={submitting} className="w-full">
        Sign in
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        New to ZemaMarket?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
