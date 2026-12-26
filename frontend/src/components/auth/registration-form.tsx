"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerAccount } from "@/lib/api/auth";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export interface RegistrationFormProps {
  defaultRole?: "customer" | "seller";
}

export function RegistrationForm({ defaultRole = "customer" }: RegistrationFormProps) {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [role, setRole] = useState<"customer" | "seller">(defaultRole);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerAccount({
        username,
        email,
        password,
        firstName,
        lastName,
        phoneNumber,
        role,
      });
      await refreshSession();
      router.push(res.user.role === "seller" ? "/dashboard/seller" : "/dashboard/customer");
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      {error ? <NotificationBanner variant="error" title="Registration failed" message={error} /> : null}

      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Account role">
        <Button
          variant={role === "customer" ? "primary" : "outline"}
          size="sm"
          onClick={() => setRole("customer")}
        >
          Customer Account
        </Button>
        <Button
          variant={role === "seller" ? "primary" : "outline"}
          size="sm"
          onClick={() => setRole("seller")}
        >
          Seller Account
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="reg-first-name" label="First name">
          <Input id="reg-first-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </FormField>
        <FormField id="reg-last-name" label="Last name">
          <Input id="reg-last-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </FormField>
      </div>

      <FormField id="reg-username" label="Username" required>
        <Input
          id="reg-username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </FormField>

      <FormField id="reg-email" label="Email address" required>
        <Input
          id="reg-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </FormField>

      <FormField id="reg-phone" label="Phone number">
        <Input
          id="reg-phone"
          type="tel"
          placeholder="+251..."
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="reg-password" label="Password" required>
          <Input
            id="reg-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        <FormField id="reg-confirm" label="Confirm password" required>
          <Input
            id="reg-confirm"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </FormField>
      </div>

      <Button type="submit" isLoading={submitting} className="w-full">
        Create {role === "seller" ? "Seller" : "Customer"} Account
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
