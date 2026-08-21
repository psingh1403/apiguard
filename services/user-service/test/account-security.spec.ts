import { Test, TestingModule } from '@nestjs/testing';
import { AccountService } from '../src/services/account.service';
import { UserRepository } from '../src/repositories/user.repository';
import { AccountRepository } from '../src/repositories/account.repository';
import { BadRequestException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

describe('AccountService — Account & Security Center Tests', () => {
  let service: AccountService;
  let mockUserRepo: Partial<Record<keyof UserRepository, jest.Mock>>;
  let mockAccountRepo: Partial<Record<keyof AccountRepository, jest.Mock>>;

  const mockUser = {
    id: 'a0000000-0000-0000-0000-000000000001',
    first_name: 'Pushpendra',
    last_name: 'Singh',
    email: 'admin@apiguard.dev',
    password_hash: bcrypt.hashSync('Password123!', 10),
    phone: '+1-555-0101',
    status: 'active',
    email_verified: true,
    roles: ['admin'],
    created_at: new Date('2026-08-20T10:00:00Z'),
    updated_at: new Date('2026-08-20T10:00:00Z'),
  };

  beforeEach(async () => {
    mockUserRepo = {
      findById: jest.fn().mockResolvedValue(mockUser),
      update: jest.fn().mockImplementation((id, data) => Promise.resolve({ ...mockUser, ...data })),
    };

    mockAccountRepo = {
      updatePassword: jest.fn().mockResolvedValue(undefined),
      logActivity: jest.fn().mockResolvedValue(undefined),
      getPreferences: jest.fn().mockResolvedValue({
        userId: mockUser.id,
        theme: 'system',
        language: 'en',
        timezone: 'UTC',
        updatedAt: new Date().toISOString(),
      }),
      upsertPreferences: jest.fn().mockImplementation((userId, data) =>
        Promise.resolve({
          userId,
          theme: data.theme || 'system',
          language: data.language || 'en',
          timezone: data.timezone || 'UTC',
          updatedAt: new Date().toISOString(),
        })
      ),
      getNotificationPreferences: jest.fn().mockResolvedValue({
        userId: mockUser.id,
        securityNewLogin: true,
        securityFailedLogin: true,
        securityPasswordChanged: true,
        securityNewSession: true,
        securityAccountSuspended: true,
        platformServiceIncidents: true,
        platformMaintenance: true,
        platformProductUpdates: false,
        updatedAt: new Date().toISOString(),
      }),
      upsertNotificationPreferences: jest.fn().mockImplementation((userId, data) =>
        Promise.resolve({
          userId,
          securityNewLogin: data.securityNewLogin ?? true,
          securityFailedLogin: data.securityFailedLogin ?? true,
          securityPasswordChanged: data.securityPasswordChanged ?? true,
          securityNewSession: data.securityNewSession ?? true,
          securityAccountSuspended: data.securityAccountSuspended ?? true,
          platformServiceIncidents: data.platformServiceIncidents ?? true,
          platformMaintenance: data.platformMaintenance ?? true,
          platformProductUpdates: data.platformProductUpdates ?? false,
          updatedAt: new Date().toISOString(),
        })
      ),
      getActiveSessions: jest.fn().mockResolvedValue([
        {
          id: 'sess-1',
          userId: mockUser.id,
          userAgent: 'Chrome 120 on Windows 11',
          ipAddress: '192.168.1.100',
          isCurrentSession: true,
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
          createdAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
        },
      ]),
      revokeSession: jest.fn().mockResolvedValue(true),
      revokeAllOtherSessions: jest.fn().mockResolvedValue(2),
      getActivityLogs: jest.fn().mockResolvedValue([
        {
          id: 'act-1',
          userId: mockUser.id,
          eventType: 'LOGIN_SUCCESS',
          description: 'Successful login from Chrome Windows',
          createdAt: new Date().toISOString(),
        },
      ]),
      getLoginAttempts: jest.fn().mockResolvedValue([
        {
          id: 'log-1',
          userId: mockUser.id,
          email: mockUser.email,
          ipAddress: '192.168.1.100',
          success: true,
          attemptedAt: new Date().toISOString(),
        },
      ]),
      createEmailVerificationToken: jest.fn().mockResolvedValue(undefined),
      verifyEmailToken: jest.fn().mockResolvedValue({ userId: mockUser.id }),
      setEmailVerified: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountService,
        { provide: UserRepository, useValue: mockUserRepo },
        { provide: AccountRepository, useValue: mockAccountRepo },
      ],
    }).compile();

    service = module.get<AccountService>(AccountService);
  });

  describe('Profile Management', () => {
    it('should retrieve own profile details', async () => {
      const profile = await service.getProfile(mockUser.id);
      expect(profile.id).toBe(mockUser.id);
      expect(profile.email).toBe(mockUser.email);
      expect(profile.roles).toContain('admin');
    });

    it('should update personal profile information and log activity', async () => {
      const updated = await service.updateProfile(mockUser.id, {
        firstName: 'Pushpendra',
        lastName: 'Updated',
        phone: '15559999999',
      });
      expect(mockUserRepo.update).toHaveBeenCalled();
      expect(mockAccountRepo.logActivity).toHaveBeenCalledWith(
        mockUser.id,
        'PROFILE_UPDATED',
        expect.any(String),
        undefined,
        undefined,
        expect.any(Object)
      );
    });

    it('should reject invalid first name, last name, or non-numeric phone', async () => {
      await expect(
        service.updateProfile(mockUser.id, { firstName: 'Jo' })
      ).rejects.toThrow('First name must be between 3 and 100 characters');

      await expect(
        service.updateProfile(mockUser.id, { firstName: 'John123' })
      ).rejects.toThrow('First name can only contain letters');

      await expect(
        service.updateProfile(mockUser.id, { lastName: 'Doe!' })
      ).rejects.toThrow('Last name can only contain letters');

      await expect(
        service.updateProfile(mockUser.id, { phone: 'invalid-phone' })
      ).rejects.toThrow('Phone number must contain between 10 and 15 digits');
    });
  });

  describe('Password & Security', () => {
    it('should successfully change password when current password matches and requirements are met', async () => {
      await service.changePassword(mockUser.id, {
        currentPassword: 'Password123!',
        newPassword: 'NewSecurePassword2026!#',
        confirmPassword: 'NewSecurePassword2026!#',
      });
      expect(mockAccountRepo.updatePassword).toHaveBeenCalled();
      expect(mockAccountRepo.logActivity).toHaveBeenCalledWith(
        mockUser.id,
        'PASSWORD_CHANGED',
        expect.any(String),
        undefined,
        undefined
      );
    });

    it('should reject password change when current password is wrong', async () => {
      await expect(
        service.changePassword(mockUser.id, {
          currentPassword: 'WrongPassword!',
          newPassword: 'NewSecurePassword2026!#',
          confirmPassword: 'NewSecurePassword2026!#',
        })
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should reject password change when new password is too weak', async () => {
      await expect(
        service.changePassword(mockUser.id, {
          currentPassword: 'Password123!',
          newPassword: 'short',
          confirmPassword: 'short',
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject password change when confirmation does not match', async () => {
      await expect(
        service.changePassword(mockUser.id, {
          currentPassword: 'Password123!',
          newPassword: 'NewSecurePassword2026!#',
          confirmPassword: 'DifferentPassword2026!#',
        })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('Session Management', () => {
    it('should list active user sessions', async () => {
      const sessions = await service.getSessions(mockUser.id);
      expect(sessions.length).toBe(1);
      expect(sessions[0].userAgent).toContain('Chrome');
      expect(sessions[0].isCurrentSession).toBe(true);
    });

    it('should revoke individual session', async () => {
      const result = await service.revokeSession(mockUser.id, 'sess-1');
      expect(result.success).toBe(true);
      expect(mockAccountRepo.logActivity).toHaveBeenCalledWith(
        mockUser.id,
        'SESSION_REVOKED',
        expect.any(String),
        undefined,
        undefined,
        expect.any(Object)
      );
    });

    it('should revoke all other active sessions', async () => {
      const result = await service.revokeAllOtherSessions(mockUser.id, 'sess-current');
      expect(result.count).toBe(2);
      expect(mockAccountRepo.logActivity).toHaveBeenCalledWith(
        mockUser.id,
        'ALL_SESSIONS_REVOKED',
        expect.any(String),
        undefined,
        undefined,
        expect.any(Object)
      );
    });
  });

  describe('Preferences & Notifications', () => {
    it('should get and update user preferences', async () => {
      const prefs = await service.getPreferences(mockUser.id);
      expect(prefs.theme).toBe('system');

      const updated = await service.updatePreferences(mockUser.id, { theme: 'dark', timezone: 'America/Chicago' });
      expect(updated.theme).toBe('dark');
      expect(updated.timezone).toBe('America/Chicago');
    });

    it('should get and update notification preferences', async () => {
      const notifs = await service.getNotificationPreferences(mockUser.id);
      expect(notifs.securityNewLogin).toBe(true);

      const updated = await service.updateNotificationPreferences(mockUser.id, { platformProductUpdates: true });
      expect(updated.platformProductUpdates).toBe(true);
    });
  });
});
