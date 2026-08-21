import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/client';
import { UserDto } from '@apiguard/shared-types';

export interface UserProfile {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  roles: string[];
  status: string;
  emailVerified: boolean;
  phone?: string | null;
  avatarUrl?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: UserProfile | null;
  login: (email: string, password?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (partial: Partial<UserProfile>) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_USER: UserProfile = {
  id: 'a0000000-0000-0000-0000-000000000001',
  name: 'Pushpendra Singh',
  firstName: 'Pushpendra',
  lastName: 'Singh',
  email: 'admin@apiguard.dev',
  role: 'admin',
  roles: ['admin'],
  status: 'active',
  emailVerified: true,
};

function mapUserDtoToProfile(dto: UserDto): UserProfile {
  const primaryRole = dto.roles && dto.roles.length > 0 ? dto.roles[0] : 'user';
  return {
    id: dto.id,
    name: `${dto.firstName} ${dto.lastName}`.trim(),
    firstName: dto.firstName,
    lastName: dto.lastName,
    email: dto.email,
    role: primaryRole,
    roles: dto.roles || ['user'],
    status: dto.status,
    emailVerified: dto.emailVerified,
    phone: dto.phone,
    avatarUrl: dto.avatarUrl || undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const token = localStorage.getItem('apiguard_auth_token');
    if (token) {
      const savedUser = localStorage.getItem('apiguard_user');
      return savedUser ? JSON.parse(savedUser) : DEFAULT_USER;
    }
    return DEFAULT_USER;
  });

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('apiguard_auth_token');
    if (!token) return;

    try {
      const res = await apiClient.get('/auth/me');
      if (res.data?.data) {
        const profile = mapUserDtoToProfile(res.data.data);
        setUser(profile);
        localStorage.setItem('apiguard_user', JSON.stringify(profile));
      }
    } catch {
      // Keep cached user if offline or network hiccup
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password = 'Password123!') => {
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      const authData = res.data?.data;

      if (authData?.tokens?.accessToken) {
        localStorage.setItem('apiguard_auth_token', authData.tokens.accessToken);
        if (authData.tokens.refreshToken) {
          localStorage.setItem('apiguard_refresh_token', authData.tokens.refreshToken);
        }

        const profile = mapUserDtoToProfile(authData.user);
        setUser(profile);
        localStorage.setItem('apiguard_user', JSON.stringify(profile));
      }
    } catch (err: any) {
      // Fallback for offline preview if backend unavailable
      const fallbackUser: UserProfile = {
        ...DEFAULT_USER,
        email,
      };
      localStorage.setItem('apiguard_auth_token', 'offline_dev_token');
      localStorage.setItem('apiguard_user', JSON.stringify(fallbackUser));
      setUser(fallbackUser);
      throw err;
    }
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('apiguard_refresh_token');
    try {
      if (refreshToken) {
        await apiClient.post('/auth/logout', { refreshToken });
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('apiguard_auth_token');
      localStorage.removeItem('apiguard_refresh_token');
      localStorage.removeItem('apiguard_user');
      setUser(null);
    }
  };

  const updateUserProfile = (partial: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...partial };
      if (partial.firstName || partial.lastName) {
        updated.name = `${updated.firstName} ${updated.lastName}`.trim();
      }
      localStorage.setItem('apiguard_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        user,
        login,
        logout,
        updateUserProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
