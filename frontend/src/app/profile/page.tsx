"use client";

import { useState, type FormEvent } from "react";
import { updateMyProfile } from "@/lib/api/auth";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { useAuth } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NotificationBanner } from "@/components/feedback/notification-banner";
import { LoyaltyReferralPanel } from "@/components/engagement/loyalty-referral-panel";

export default function ProfilePage() {
  const { user, refreshSession } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? "");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    setError(null);
    try {
      await updateMyProfile({ firstName, lastName, phoneNumber });
      await refreshSession();
      setSaved(true);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <main className="marketplace-container max-w-2xl py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? <NotificationBanner variant="error" title="Update failed" message={error} /> : null}
            {saved ? (
              <NotificationBanner variant="success" title="Profile updated" message="Your changes have been saved." />
            ) : null}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="prof-first" label="First name">
                  <Input
                    id="prof-first"
                    value={firstName || user?.firstName || ""}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </FormField>
                <FormField id="prof-last" label="Last name">
                  <Input
                    id="prof-last"
                    value={lastName || user?.lastName || ""}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </FormField>
              </div>
              <FormField id="prof-phone" label="Phone number">
                <Input
                  id="prof-phone"
                  value={phoneNumber || user?.phoneNumber || ""}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </FormField>
              <Button type="submit" isLoading={loading}>
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>
        <LoyaltyReferralPanel />
      </main>
    </ProtectedRoute>
  );
}
