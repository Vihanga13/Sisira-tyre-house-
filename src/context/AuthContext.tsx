'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { User } from '../types/index';

interface AuthStatus {
  staffSetupRequired: boolean;
  envAdminPasscodeConfigured: boolean;
  demoLoginEnabled: boolean;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  authStatus: AuthStatus | null;
  loadingStatus: boolean;
  login: (email: string, password: string) => Promise<User>;
  demoLogin: (role: 'CUSTOMER' | 'ADMIN' | 'DELIVERY') => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    vehicleInfo?: string;
  }) => Promise<User>;
  bootstrapStaff: (payload: {
    adminPassword: string;
    deliveryPassword: string;
    signInAs: 'ADMIN' | 'DELIVERY';
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUserDirect: (user: User) => void;
  authFetch: <T>(url: string, options?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Keep auth token strictly in React memory (never localStorage/sessionStorage)
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const loadAuthStatus = useCallback(async () => {
    try {
      const [statusResult, meResult] = await Promise.allSettled([
        apiRequest<AuthStatus>('/api/auth/status'),
        apiRequest<{ user: User }>('/api/auth/me'),
      ]);
      if (statusResult.status === 'fulfilled') {
        setAuthStatus(statusResult.value);
      }
      if (meResult.status === 'fulfilled') {
        setUser(meResult.value.user);
      }
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const demoLogin = useCallback(async (role: 'CUSTOMER' | 'ADMIN' | 'DELIVERY') => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      vehicleInfo?: string;
    }) => {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const bootstrapStaff = useCallback(
    async (payload: {
      adminPassword: string;
      deliveryPassword: string;
      signInAs: 'ADMIN' | 'DELIVERY';
    }) => {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/bootstrap-staff', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setToken(res.token);
      setUser(res.user);
      await loadAuthStatus();
      return res.user;
    },
    [loadAuthStatus]
  );

  const logout = useCallback(async () => {
    const activeToken = token;
    setToken(null);
    setUser(null);
    await apiRequest('/api/auth/logout', {
      method: 'POST',
      ...(activeToken ? { token: activeToken } : {}),
    }).catch(() => {});
  }, [token]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/me', token ? { token } : {});
      setUser(res.user);
    } catch {
      setToken(null);
      setUser(null);
    }
  }, [token]);

  const authFetch = useCallback(
    <T,>(url: string, options: RequestInit = {}) => {
      return apiRequest<T>(url, { ...options, token });
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authStatus,
        loadingStatus,
        login,
        demoLogin,
        register,
        bootstrapStaff,
        logout,
        refreshUser,
        setUserDirect: setUser,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
