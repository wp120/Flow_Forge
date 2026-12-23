import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch, waitForBackend } from "../lib/api";
import type { BackendStatus, CurrentUser } from "../types/auth";

type AuthContextValue = {
  currentUser: CurrentUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  backendStatus: BackendStatus;
  retryBackend: () => void;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: (role?: "ADMIN" | "USER") => Promise<void>;
  register: (payload: {
    companyName: string;
    name: string;
    email: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("waking");
  const [retryCount, setRetryCount] = useState(0);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: CurrentUser }>("/api/auth/me");
      setCurrentUser(data.user);
    } catch {
      setCurrentUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const initialize = useCallback(async () => {
    try {
      await waitForBackend();
      setBackendStatus("ready");
      await refreshUser();
    } catch {
      setBackendStatus("unavailable");
      setCurrentUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    initialize();
  }, [initialize, retryCount]);

  const retryBackend = useCallback(() => {
    setBackendStatus("waking");
    setLoading(true);
    setRetryCount((count) => count + 1);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ user: CurrentUser; message?: string }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
    );
    setCurrentUser(data.user);
  }, []);

  const demoLogin = useCallback(async (role: "ADMIN" | "USER" = "ADMIN") => {
    const data = await apiFetch<{ user: CurrentUser; message?: string }>(
      "/api/auth/demo-login",
      {
        method: "POST",
        body: JSON.stringify({ role }),
      },
    );
    setCurrentUser(data.user);
  }, []);

  const register = useCallback(
    async (payload: {
      companyName: string;
      name: string;
      email: string;
      password: string;
    }) => {
      const data = await apiFetch<{ user: CurrentUser; message?: string }>(
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );
      setCurrentUser(data.user);
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch<{ message?: string }>("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      setCurrentUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      isAuthenticated: Boolean(currentUser),
      loading,
      backendStatus,
      retryBackend,
      login,
      demoLogin,
      register,
      logout,
      refreshUser,
    }),
    [
      currentUser,
      loading,
      backendStatus,
      retryBackend,
      login,
      demoLogin,
      register,
      logout,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
