"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getMeApi, loginApi, registerApi } from "@/services/auth.service";
import type { LoginPayload, RegisterPayload, User } from "@/types/auth";
import { setUnauthorizedHandler } from "@/utils/apiClient";
import {
  clearAuthCookies,
  getAuthToken,
  getStoredUser,
  setAuthCookies,
} from "@/utils/cookies";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const logout = useCallback(() => {
    clearAuthCookies();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const savedToken = getAuthToken();
      const savedUser = getStoredUser();

      if (!savedToken) {
        clearAuthCookies();
        if (active) {
          setIsInitializing(false);
        }
        return;
      }

      setToken(savedToken);
      if (savedUser) {
        setUser(savedUser);
      }

      try {
        const freshUser = await getMeApi();
        if (!active) return;
        setUser(freshUser);
        setAuthCookies(savedToken, freshUser);
      } catch {
        if (!active) return;
        clearAuthCookies();
        setToken(null);
        setUser(null);
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    hydrateSession();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const data = await loginApi(payload);
    setAuthCookies(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const data = await registerApi(payload);
    setAuthCookies(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isInitializing,
      login,
      register,
      logout,
    }),
    [user, token, isInitializing, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
