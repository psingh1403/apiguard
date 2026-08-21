import { apiClient } from './client';
import {
  UserDto,
  UpdateProfileDto,
  ChangePasswordDto,
  UserSessionDto,
  UserActivityEventDto,
  UserLoginAttemptDto,
  UserPreferencesDto,
  UpdateUserPreferencesDto,
  NotificationPreferencesDto,
  UpdateNotificationPreferencesDto,
} from '@apiguard/shared-types';

export const accountApi = {
  async getProfile(): Promise<UserDto> {
    const res = await apiClient.get('/users/me');
    return res.data?.data;
  },

  async updateProfile(data: UpdateProfileDto): Promise<UserDto> {
    const res = await apiClient.patch('/users/me', data);
    return res.data?.data;
  },

  async uploadAvatar(avatar: string): Promise<UserDto> {
    const res = await apiClient.post('/users/me/avatar', { avatar });
    return res.data?.data;
  },

  async removeAvatar(): Promise<UserDto> {
    const res = await apiClient.delete('/users/me/avatar');
    return res.data?.data;
  },

  async changePassword(data: ChangePasswordDto): Promise<{ message: string }> {
    const res = await apiClient.post('/auth/change-password', data);
    return res.data?.data;
  },

  async resendVerificationEmail(): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post('/auth/email/resend');
    return res.data?.data;
  },

  async verifyEmail(token: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post('/auth/email/verify', { token });
    return res.data?.data;
  },

  async getSessions(): Promise<UserSessionDto[]> {
    const res = await apiClient.get('/auth/sessions');
    return res.data?.data || [];
  },

  async revokeSession(sessionId: string): Promise<{ success: boolean }> {
    const res = await apiClient.delete(`/auth/sessions/${sessionId}`);
    return res.data?.data;
  },

  async revokeAllOtherSessions(): Promise<{ count: number }> {
    const res = await apiClient.post('/auth/sessions/revoke-all');
    return res.data?.data;
  },

  async getActivity(limit = 50): Promise<UserActivityEventDto[]> {
    const res = await apiClient.get('/users/me/activity', { params: { limit } });
    return res.data?.data || [];
  },

  async getLoginAttempts(limit = 50): Promise<UserLoginAttemptDto[]> {
    const res = await apiClient.get('/users/me/login-attempts', { params: { limit } });
    return res.data?.data || [];
  },

  async getPreferences(): Promise<UserPreferencesDto> {
    const res = await apiClient.get('/users/me/preferences');
    return res.data?.data;
  },

  async updatePreferences(data: UpdateUserPreferencesDto): Promise<UserPreferencesDto> {
    const res = await apiClient.patch('/users/me/preferences', data);
    return res.data?.data;
  },

  async getNotificationPreferences(): Promise<NotificationPreferencesDto> {
    const res = await apiClient.get('/users/me/notifications');
    return res.data?.data;
  },

  async updateNotificationPreferences(data: UpdateNotificationPreferencesDto): Promise<NotificationPreferencesDto> {
    const res = await apiClient.patch('/users/me/notifications', data);
    return res.data?.data;
  },
};
