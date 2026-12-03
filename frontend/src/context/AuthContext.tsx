import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, API_BASE_URL, registerSessionLostHandler, setAccessToken } from '@/lib/api';
import type { ApiResponse, AuthResponse, RoleName, UserSummary } from '@/types/api';
import axios from 'axios';

interface AuthContextValue {
  user: UserSummary | null;
  accessToken: string | null;
  loading: boolean;
  companySettings: Record<string, string>;
  refreshPublicSettings: () => Promise<void>;
  login: (identifier: string, password: string, portal?: RoleName) => Promise<UserSummary>;
  register: (payload: Record<string, string>) => Promise<UserSummary>;
  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => Promise<UserSummary>;
  logout: () => Promise<void>;
  setAuthFromResponse: (res: AuthResponse) => UserSummary;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [companySettings, setCompanySettings] = useState<Record<string, string>>({});

  const refreshPublicSettings = useCallback(async () => {
    try {
      const res = await api.get<ApiResponse<Record<string, string>>>('/api/public/settings');
      if (res.data?.data) {
        setCompanySettings(res.data.data);
      }
    } catch {
      // Fallback stays empty; UI displays graceful labels until backend responds
    }
  }, []);

  const setAuthFromResponse = useCallback((auth: AuthResponse): UserSummary => {
    setAccessToken(auth.accessToken);
    setToken(auth.accessToken);
    setUser(auth.user);
    return auth.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // ignore network error on logout
    } finally {
      setAccessToken(null);
      setToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    registerSessionLostHandler(() => {
      setToken(null);
      setUser(null);
    });

    const bootstrap = async () => {
      await refreshPublicSettings();
      try {
        const res = await axios.post<ApiResponse<AuthResponse>>(
          `${API_BASE_URL}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        if (res.data?.data?.accessToken) {
          setAuthFromResponse(res.data.data);
        }
      } catch {
        setAccessToken(null);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    void bootstrap();
  }, [refreshPublicSettings, setAuthFromResponse]);

  const login = useCallback(
    async (identifier: string, password: string, portal?: RoleName) => {
      const url = portal ? `/api/auth/login?portal=${portal}` : '/api/auth/login';
      const res = await api.post<ApiResponse<AuthResponse>>(url, { identifier, password });
      return setAuthFromResponse(res.data.data);
    },
    [setAuthFromResponse]
  );

  const register = useCallback(
    async (payload: Record<string, string>) => {
      const res = await api.post<ApiResponse<AuthResponse>>('/api/auth/register', payload);
      return setAuthFromResponse(res.data.data);
    },
    [setAuthFromResponse]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string, confirmPassword: string) => {
      const res = await api.post<ApiResponse<AuthResponse>>('/api/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      return setAuthFromResponse(res.data.data);
    },
    [setAuthFromResponse]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken: token,
        loading,
        companySettings,
        refreshPublicSettings,
        login,
        register,
        changePassword,
        logout,
        setAuthFromResponse,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
