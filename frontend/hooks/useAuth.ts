"use client";

import { useState, useEffect, useCallback } from "react";
import { User, UserRole, LoginCredentials, SignupData } from "@/types";
import { authService } from "@/services/auth";
import { clearAuthToken, getStoredUser } from "@/lib/api";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import { useRouter } from "next/navigation";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export function useAuth() {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    const storedUser = getStoredUser<User>();
    if (storedUser) {
      setState({ user: storedUser, isLoading: false, isAuthenticated: true });
      // Silently refresh user data in background
      authService
        .getMe()
        .then((freshUser) => {
          setState({ user: freshUser, isLoading: false, isAuthenticated: true });
        })
        .catch(() => {
          clearAuthToken();
          setState({ user: null, isLoading: false, isAuthenticated: false });
        });
    } else {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<void> => {
      setState((prev) => ({ ...prev, isLoading: true }));
      try {
        const session = await authService.login(credentials);
        setState({ user: session.user, isLoading: false, isAuthenticated: true });
        const homeRoute = ROLE_HOME_ROUTES[session.user.role as UserRole];
        router.push(homeRoute);
      } catch (error) {
        setState((prev) => ({ ...prev, isLoading: false }));
        throw error;
      }
    },
    [router]
  );

  const signup = useCallback(
    async (data: SignupData): Promise<void> => {
      setState((prev) => ({ ...prev, isLoading: true }));
      try {
        const session = await authService.signup(data);
        setState({ user: session.user, isLoading: false, isAuthenticated: true });
        const homeRoute = ROLE_HOME_ROUTES[session.user.role as UserRole];
        router.push(homeRoute);
      } catch (error) {
        setState((prev) => ({ ...prev, isLoading: false }));
        throw error;
      }
    },
    [router]
  );

  const logout = useCallback(async (): Promise<void> => {
    await authService.logout();
    setState({ user: null, isLoading: false, isAuthenticated: false });
    router.push("/login");
  }, [router]);

  const hasRole = useCallback(
    (...roles: UserRole[]): boolean => {
      if (!state.user) return false;
      return roles.includes(state.user.role as UserRole);
    },
    [state.user]
  );

  return {
    user: state.user,
    isLoading: state.isLoading,
    isAuthenticated: state.isAuthenticated,
    login,
    signup,
    logout,
    hasRole,
  };
}
