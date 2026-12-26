"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { confirmPasswordRecovery, requestPasswordRecovery } from "@/lib/api/auth";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [uid, setUid] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await requestPasswordRecovery(email);
      setMessage(res.detail);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await confirmPasswordRecovery({ uid, token, newPassword });
      setMessage(res.detail);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="marketplace-container flex flex-1 items-center justify-center py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Password Recovery</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error ? <NotificationBanner variant="error" title="Error" message={error} /> : null}
          {message ? <NotificationBanner variant="success" title="Update" message={message} /> : null}

          <form onSubmit={(e) => void handleRequest(e)} className="space-y-3">
            <FormField id="rec-email" label="Account Email" required>
              <Input
                id="rec-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>
            <Button type="submit" isLoading={loading} className="w-full">
              Send Recovery Instructions
            </Button>
          </form>

          <form onSubmit={(e) => void handleReset(e)} className="space-y-3 border-t border-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Already have a recovery token?
            </p>
            <FormField id="rec-uid" label="User ID Token" required>
              <Input id="rec-uid" required value={uid} onChange={(e) => setUid(e.target.value)} />
            </FormField>
            <FormField id="rec-token" label="Reset Token" required>
              <Input id="rec-token" required value={token} onChange={(e) => setToken(e.target.value)} />
            </FormField>
            <FormField id="rec-password" label="New Password" required>
              <Input
                id="rec-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </FormField>
            <Button type="submit" variant="outline" isLoading={loading} className="w-full">
              Reset Password
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Back to Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
