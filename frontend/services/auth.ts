import { api, clearAuthToken, setAuthToken, setStoredUser } from "@/lib/api";
import { AuthSession, LoginCredentials, SignupData, User } from "@/types";

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const session = await api.post<AuthSession>("/api/v1/auth/login", credentials);
    setAuthToken(session.tokens.access_token);
    if (typeof window !== "undefined") {
      localStorage.setItem("medicore_refresh_token", session.tokens.refresh_token);
    }
    setStoredUser(session.user);
    return session;
  },

  async signup(data: SignupData): Promise<AuthSession> {
    const session = await api.post<AuthSession>("/api/v1/auth/signup", data);
    setAuthToken(session.tokens.access_token);
    if (typeof window !== "undefined") {
      localStorage.setItem("medicore_refresh_token", session.tokens.refresh_token);
    }
    setStoredUser(session.user);
    return session;
  },

  async logout(): Promise<void> {
    try {
      await api.post("/api/v1/auth/logout");
    } finally {
      clearAuthToken();
    }
  },

  async getMe(): Promise<User> {
    return api.get<User>("/api/v1/auth/me");
  },

  async refreshToken(refreshToken: string): Promise<AuthSession> {
    const session = await api.post<AuthSession>("/api/v1/auth/refresh", {
      refresh_token: refreshToken,
    });
    setAuthToken(session.tokens.access_token);
    setStoredUser(session.user);
    return session;
  },

  async updatePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.post("/api/v1/auth/change-password", {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },
};
