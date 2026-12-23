"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@/types";
import { API_ENDPOINTS, apiClient, setApiAccessToken } from "@/lib/api/config";

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const me = await apiClient.get<User>(API_ENDPOINTS.auth.me);
      setUser(me);
    } catch {
      setUser(null);
      setApiAccessToken(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get<User>(API_ENDPOINTS.auth.me)
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setApiAccessToken(null);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const response = await apiClient.post<{ user: User; accessToken?: string }>(
      API_ENDPOINTS.auth.login,
      { identifier, password }
    );
    if (response.accessToken) {
      setApiAccessToken(response.accessToken);
    }
    setUser(response.user);
    return response.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post(API_ENDPOINTS.auth.logout);
    } finally {
      setApiAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
      refreshSession,
    }),
    [user, isLoading, login, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
