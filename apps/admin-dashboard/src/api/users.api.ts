import { apiClient } from './client';
import {
  UserDto,
  UserStatus,
  AdminUserQueryDto,
  PaginatedUsersDto,
  UserStatsDto,
  AdminUserDetailDto,
  AdminCreateUserDto,
  AdminUpdateUserDto,
  UserSessionDto,
  UserActivityEventDto,
  UserLoginAttemptDto,
} from '@apiguard/shared-types';

export const usersApi = {
  async getUsers(query?: AdminUserQueryDto): Promise<PaginatedUsersDto> {
    const res = await apiClient.get('/admin/users', { params: query });
    return res.data?.data;
  },

  async getUserStats(): Promise<UserStatsDto> {
    const res = await apiClient.get('/admin/users/stats');
    return res.data?.data;
  },

  async getUserById(id: string): Promise<AdminUserDetailDto> {
    const res = await apiClient.get(`/admin/users/${id}`);
    return res.data?.data;
  },

  async createUser(data: AdminCreateUserDto): Promise<UserDto> {
    const res = await apiClient.post('/admin/users', data);
    return res.data?.data;
  },

  async updateUser(id: string, data: AdminUpdateUserDto): Promise<UserDto> {
    const res = await apiClient.patch(`/admin/users/${id}`, data);
    return res.data?.data;
  },

  async updateStatus(id: string, status: UserStatus, reason?: string): Promise<UserDto> {
    const res = await apiClient.patch(`/admin/users/${id}/status`, { status, reason });
    return res.data?.data;
  },

  async updateRoles(id: string, roles: string[], reason?: string): Promise<UserDto> {
    const res = await apiClient.patch(`/admin/users/${id}/role`, { roles, reason });
    return res.data?.data;
  },

  async approveUser(id: string, assignedRole?: string, reason?: string): Promise<UserDto> {
    const res = await apiClient.post(`/admin/users/${id}/approve`, { assignedRole, reason });
    return res.data?.data;
  },

  async rejectUser(id: string, reason: string): Promise<UserDto> {
    const res = await apiClient.post(`/admin/users/${id}/reject`, { reason });
    return res.data?.data;
  },

  async unlockUser(id: string): Promise<UserDto> {
    const res = await apiClient.post(`/admin/users/${id}/unlock`);
    return res.data?.data;
  },

  async resetPassword(id: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post(`/admin/users/${id}/reset-password`, { newPassword });
    return res.data?.data;
  },

  async getUserSessions(id: string): Promise<UserSessionDto[]> {
    const res = await apiClient.get(`/admin/users/${id}/sessions`);
    return res.data?.data || [];
  },

  async revokeUserSession(id: string, sessionId: string): Promise<{ success: boolean }> {
    const res = await apiClient.delete(`/admin/users/${id}/sessions/${sessionId}`);
    return res.data?.data;
  },

  async getUserActivity(id: string, limit = 50): Promise<UserActivityEventDto[]> {
    const res = await apiClient.get(`/admin/users/${id}/activity`, { params: { limit } });
    return res.data?.data || [];
  },

  async getUserLoginAttempts(id: string, limit = 50): Promise<UserLoginAttemptDto[]> {
    const res = await apiClient.get(`/admin/users/${id}/login-attempts`, { params: { limit } });
    return res.data?.data || [];
  },
};
