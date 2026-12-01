import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken, User } from "../api/client";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    email: string;
    full_name: string;
    password: string;
    phone?: string;
    role_title: string;
    preferred_language: "en" | "hi" | "ta";
  }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUserState: (updated: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function applyAccessibilityClasses(user: User | null) {
  const root = document.documentElement;
  if (user?.accessibility_text_size === "large") {
    root.classList.add("vp-text-large");
  } else {
    root.classList.remove("vp-text-large");
  }
  if (user?.accessibility_high_contrast) {
    root.classList.add("vp-high-contrast");
  } else {
    root.classList.remove("vp-high-contrast");
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      applyAccessibilityClasses(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.getMe();
      setUser(me);
      applyAccessibilityClasses(me);
    } catch {
      setStoredToken(null);
      setUser(null);
      applyAccessibilityClasses(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.login(email, password);
    setStoredToken(res.access_token);
    setUser(res.user);
    applyAccessibilityClasses(res.user);
    return res.user;
  };

  const register = async (payload: {
    email: string;
    full_name: string;
    password: string;
    phone?: string;
    role_title: string;
    preferred_language: "en" | "hi" | "ta";
  }): Promise<User> => {
    const res = await api.register(payload);
    setStoredToken(res.access_token);
    setUser(res.user);
    applyAccessibilityClasses(res.user);
    return res.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    applyAccessibilityClasses(null);
  };

  const updateUserState = (updated: User) => {
    setUser(updated);
    applyAccessibilityClasses(updated);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, updateUserState }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
