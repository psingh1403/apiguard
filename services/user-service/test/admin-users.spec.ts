import { AdminUserService } from '../src/services/admin-user.service';
import { UserRepository, UserEntity } from '../src/repositories/user.repository';
import { AccountRepository } from '../src/repositories/account.repository';
import { RbacGuard } from '../src/guards/rbac.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';

describe('AdminUserService & RBAC Guard Tests', () => {
  let adminService: AdminUserService;
  let mockUserRepo: Partial<UserRepository>;
  let mockAccountRepo: Partial<AccountRepository>;

  const mockPendingUser: UserEntity = {
    id: '33333333-3333-3333-3333-333333333333',
    first_name: 'David',
    last_name: 'Kim',
    email: 'david.kim@enterprise.dev',
    password_hash: 'hash',
    phone: null,
    avatar_url: null,
    status: 'pending',
    email_verified: false,
    requested_role: 'operator',
    roles: ['user'],
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockLockedUser: UserEntity = {
    id: '44444444-4444-4444-4444-444444444444',
    first_name: 'Eve',
    last_name: 'Johnson',
    email: 'eve.johnson@enterprise.dev',
    password_hash: 'hash',
    phone: null,
    avatar_url: null,
    status: 'locked',
    locked_until: new Date(Date.now() + 600000),
    email_verified: true,
    roles: ['user'],
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(() => {
    mockUserRepo = {
      findPaginated: jest.fn().mockResolvedValue({
        items: [mockPendingUser, mockLockedUser],
        total: 2,
        limit: 25,
        offset: 0,
      }),
      getUserStats: jest.fn().mockResolvedValue({
        totalUsers: 12,
        activeUsers: 8,
        pendingUsers: 2,
        lockedUsers: 1,
        suspendedUsers: 1,
        inactiveUsers: 0,
        roleDistribution: { admin: 2, operator: 4, auditor: 2, user: 4 },
      }),
      findById: jest.fn().mockImplementation((id: string) => {
        if (id === mockPendingUser.id) return Promise.resolve({ ...mockPendingUser });
        if (id === mockLockedUser.id) return Promise.resolve({ ...mockLockedUser });
        return Promise.resolve(null);
      }),
      getUserDetail: jest.fn().mockResolvedValue({
        ...mockPendingUser,
        firstName: mockPendingUser.first_name,
        lastName: mockPendingUser.last_name,
        emailVerified: mockPendingUser.email_verified,
        sessionsCount: 1,
        recentLoginAttempts: [],
        recentActivity: [],
      }),
      create: jest.fn().mockResolvedValue(mockPendingUser),
      update: jest.fn().mockImplementation((id: string, data: any) => {
        return Promise.resolve({
          ...mockPendingUser,
          ...data,
        });
      }),
      updateUserRoles: jest.fn().mockResolvedValue(['operator']),
      clearLockout: jest.fn().mockResolvedValue(undefined),
      revokeAllUserRefreshTokens: jest.fn().mockResolvedValue(1),
    };

    mockAccountRepo = {
      logActivity: jest.fn().mockResolvedValue(undefined),
      getActiveSessions: jest.fn().mockResolvedValue([]),
      revokeSession: jest.fn().mockResolvedValue(true),
      getActivityLogs: jest.fn().mockResolvedValue([]),
      getLoginAttempts: jest.fn().mockResolvedValue([]),
      updatePassword: jest.fn().mockResolvedValue(undefined),
    };

    const mockEmailService = {
      sendVerificationEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
      sendPasswordResetEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
      sendAccountApprovedEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
      sendSecurityAlertEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
    };

    adminService = new AdminUserService(
      mockUserRepo as UserRepository,
      mockAccountRepo as AccountRepository,
      mockEmailService as any
    );
  });

  describe('AdminUserService Operations', () => {
    it('should query paginated users with filters', async () => {
      const result = await adminService.getUsers({ status: 'pending', limit: 10 });
      expect(result.total).toBe(2);
      expect(mockUserRepo.findPaginated).toHaveBeenCalledWith({ status: 'pending', limit: 10 });
    });

    it('should fetch aggregated user metrics', async () => {
      const stats = await adminService.getUserStats();
      expect(stats.totalUsers).toBe(12);
      expect(stats.pendingUsers).toBe(2);
      expect(stats.roleDistribution.admin).toBe(2);
    });

    it('should approve a pending access request and activate account', async () => {
      const approved = await adminService.approveUser(
        mockPendingUser.id,
        'operator',
        'Approved by DevOps Lead',
        'admin-uuid'
      );

      expect(approved.status).toBe('active');
      expect(approved.roles).toContain('operator');
      expect(mockUserRepo.updateUserRoles).toHaveBeenCalledWith(mockPendingUser.id, ['operator']);
      expect(mockUserRepo.update).toHaveBeenCalledWith(mockPendingUser.id, expect.objectContaining({ status: 'active' }));
      expect(mockAccountRepo.logActivity).toHaveBeenCalled();
    });

    it('should reject a pending access request and set to inactive', async () => {
      const rejected = await adminService.rejectUser(
        mockPendingUser.id,
        'Invalid domain',
        'admin-uuid'
      );

      expect(mockUserRepo.update).toHaveBeenCalledWith(mockPendingUser.id, { status: 'inactive' });
      expect(mockAccountRepo.logActivity).toHaveBeenCalled();
    });

    it('should manually unlock a locked user account', async () => {
      await adminService.unlockUser(mockLockedUser.id, 'admin-uuid');

      expect(mockUserRepo.clearLockout).toHaveBeenCalledWith(mockLockedUser.id);
      expect(mockAccountRepo.logActivity).toHaveBeenCalled();
    });

    it('should revoke user session and audit event', async () => {
      const res = await adminService.revokeUserSession(
        mockPendingUser.id,
        'session-uuid',
        'admin-uuid'
      );

      expect(res.success).toBe(true);
      expect(mockAccountRepo.revokeSession).toHaveBeenCalledWith(mockPendingUser.id, 'session-uuid');
      expect(mockAccountRepo.logActivity).toHaveBeenCalled();
    });
  });

  describe('RbacGuard Authorization Tests', () => {
    let rbacGuard: RbacGuard;
    let reflector: Reflector;

    beforeEach(() => {
      reflector = new Reflector();
      rbacGuard = new RbacGuard(reflector);
    });

    const createMockContext = (roles: string[] | undefined, requiredRoles: string[]): ExecutionContext => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(requiredRoles);
      return {
        getHandler: jest.fn(),
        getClass: jest.fn(),
        switchToHttp: () => ({
          getRequest: () => ({
            user: roles ? { id: 'u1', email: 'test@dev.com', roles } : undefined,
          }),
        }),
      } as unknown as ExecutionContext;
    };

    it('should allow access if no roles are required', () => {
      const context = createMockContext(['user'], []);
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
      expect(rbacGuard.canActivate(context)).toBe(true);
    });

    it('should allow root admin unrestricted access regardless of required role', () => {
      const context = createMockContext(['admin'], ['operator']);
      expect(rbacGuard.canActivate(context)).toBe(true);
    });

    it('should allow user possessing one of the matching required roles', () => {
      const context = createMockContext(['operator', 'developer'], ['operator']);
      expect(rbacGuard.canActivate(context)).toBe(true);
    });

    it('should throw ForbiddenException if user lacks required role', () => {
      const context = createMockContext(['user'], ['admin', 'operator']);
      expect(() => rbacGuard.canActivate(context)).toThrow(ForbiddenException);
    });
  });
});
