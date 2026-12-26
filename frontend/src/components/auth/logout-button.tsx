"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function LogoutButton({
  redirectTo = "/login",
  variant = "outline",
}: {
  redirectTo?: string;
  variant?: "outline" | "ghost" | "danger";
}) {
  const { logout } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logout();
      router.push(redirectTo);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant={variant} size="sm" isLoading={loading} onClick={() => void handleLogout()}>
      <LogOut className="h-4 w-4" aria-hidden="true" />
      <span>Sign out</span>
    </Button>
  );
}
