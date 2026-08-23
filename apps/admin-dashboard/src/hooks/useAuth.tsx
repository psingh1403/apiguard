import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth.api';
import {
  UserDto,
  UserStatus,
  RegisterRequestDto,
  RegisterResponseDto,
  ResetPasswordDto,
} from '@apiguard/shared-types';

export interface UserProfile {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  roles: string[];
  status: UserStatus;
  emailVerified: boolean;
  requestedRole?: string | null;
  lockedUntil?: string | null;
  phone?: string | null;
  avatarUrl?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserProfile | null;
  login: (email: string, password?: string) => Promise<void>;
  register: (data: RegisterRequestDto) => Promise<RegisterResponseDto>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message: string; resetToken?: string }>;
  resetPassword: (data: ResetPasswordDto) => Promise<{ success: boolean; message: string }>;
  verifyEmail: (token: string) => Promise<{ success: boolean; message: string }>;
  updateUserProfile: (partial: Partial<UserProfile>) => void;
  refreshProfile: () => Promise<void>;
  hasRole: (role: string | string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
    requestedRole: dto.requestedRole,
    lockedUntil: dto.lockedUntil,
    phone: dto.phone,
    avatarUrl: dto.avatarUrl || undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(() => {
    const token = localStorage.getItem('apiguard_auth_token');
    if (token) {
      const savedUser = localStorage.getItem('apiguard_user');
      return savedUser ? JSON.parse(savedUser) : null;
    }
    return null;
  });

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('apiguard_auth_token');
    if (!token) return;

    try {
      const profileDto = await authApi.getMe();
      if (profileDto) {
        if (profileDto.status !== 'active') {
          // Account is no longer active (suspended, locked, inactive, pending)
          localStorage.removeItem('apiguard_auth_token');
          localStorage.removeItem('apiguard_refresh_token');
          localStorage.removeItem('apiguard_user');
          setUser(null);
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
          return;
        }

        const profile = mapUserDtoToProfile(profileDto);
        setUser(profile);
        localStorage.setItem('apiguard_user', JSON.stringify(profile));
      }
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem('apiguard_auth_token');
        localStorage.removeItem('apiguard_refresh_token');
        localStorage.removeItem('apiguard_user');
        setUser(null);
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
  }, []);

  useEffect(() => {
    refreshProfile();

    const handleUnauthorized = () => {
      localStorage.removeItem('apiguard_auth_token');
      localStorage.removeItem('apiguard_refresh_token');
      localStorage.removeItem('apiguard_user');
      setUser(null);
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    };

    window.addEventListener('apiguard:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('apiguard:unauthorized', handleUnauthorized);
    };
  }, [refreshProfile]);

  const login = async (email: string, password = 'Password123!') => {
    setIsLoading(true);
    try {
      const authData = await authApi.login(email, password);

      if (authData?.tokens?.accessToken) {
        localStorage.setItem('apiguard_auth_token', authData.tokens.accessToken);
        if (authData.tokens.refreshToken) {
          localStorage.setItem('apiguard_refresh_token', authData.tokens.refreshToken);
        }

        const profile = mapUserDtoToProfile(authData.user);
        setUser(profile);
        localStorage.setItem('apiguard_user', JSON.stringify(profile));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterRequestDto): Promise<RegisterResponseDto> => {
    setIsLoading(true);
    try {
      const result = await authApi.register(data);
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    return authApi.forgotPassword({ email });
  };

  const resetPassword = async (data: ResetPasswordDto) => {
    return authApi.resetPassword(data);
  };

  const verifyEmail = async (token: string) => {
    const res = await authApi.verifyEmail(token);
    await refreshProfile();
    return res;
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('apiguard_refresh_token');
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // Ignore network errors on signout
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

  const hasRole = useCallback(
    (requiredRole: string | string[]): boolean => {
      if (!user) return false;
      const roles = user.roles || [user.role];
      if (roles.includes('admin')) return true; // Super admin has blanket authorization

      if (Array.isArray(requiredRole)) {
        return requiredRole.some((r) => roles.includes(r));
      }
      return roles.includes(requiredRole);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        isLoading,
        user,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        verifyEmail,
        updateUserProfile,
        refreshProfile,
        hasRole,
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
