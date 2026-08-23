import { apiClient } from './client';
import {
  AuthTokens,
  UserDto,
  RegisterRequestDto,
  RegisterResponseDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from '@apiguard/shared-types';

export const authApi = {
  async login(
    email: string,
    password: string
  ): Promise<{ user: UserDto; tokens: AuthTokens }> {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data?.data;
  },

  async register(data: RegisterRequestDto): Promise<RegisterResponseDto> {
    const res = await apiClient.post('/auth/register', data);
    return res.data?.data;
  },

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const res = await apiClient.post('/auth/refresh', { refreshToken });
    return res.data?.data;
  },

  async logout(refreshToken?: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post('/auth/logout', { refreshToken });
    return res.data?.data;
  },

  async logoutAll(): Promise<{ success: boolean; revokedCount: number }> {
    const res = await apiClient.post('/auth/logout-all');
    return res.data?.data;
  },

  async forgotPassword(
    data: ForgotPasswordDto
  ): Promise<{ success: boolean; message: string; resetToken?: string }> {
    const res = await apiClient.post('/auth/forgot-password', data);
    return res.data?.data;
  },

  async resetPassword(
    data: ResetPasswordDto
  ): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post('/auth/reset-password', data);
    return res.data?.data;
  },

  async verifyEmail(token: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post('/auth/verify-email', { token });
    return res.data?.data;
  },

  async getMe(): Promise<UserDto> {
    const res = await apiClient.get('/auth/me');
    return res.data?.data;
  },
};
