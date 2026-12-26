"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { confirmVerificationToken, requestVerificationToken } from "@/lib/api/auth";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { useAuth } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export default function VerifyAccountPage() {
  const { user, refreshSession } = useAuth();
  const [token, setToken] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequest = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await requestVerificationToken();
      setToken(res.token);
      setStatusMsg("Verification token generated. Confirm below to verify your account.");
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await confirmVerificationToken(token);
      await refreshSession();
      setStatusMsg("Your account is now verified.");
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <main className="marketplace-container flex flex-1 items-center justify-center py-10">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Account Verification</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? <NotificationBanner variant="error" title="Verification error" message={error} /> : null}
            {statusMsg ? <NotificationBanner variant="success" title="Status" message={statusMsg} /> : null}

            {user?.isVerified ? (
              <p className="text-sm text-success font-medium">
                Your account ({user.email}) is verified.
              </p>
            ) : (
              <>
                <Button variant="outline" isLoading={loading} onClick={() => void handleRequest()} className="w-full">
                  Generate Verification Token
                </Button>
                <form onSubmit={(e) => void handleConfirm(e)} className="space-y-3">
                  <FormField id="verify-token" label="Verification Token" required>
                    <Input
                      id="verify-token"
                      required
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                    />
                  </FormField>
                  <Button type="submit" isLoading={loading} className="w-full">
                    Confirm Verification
                  </Button>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </ProtectedRoute>
  );
}
