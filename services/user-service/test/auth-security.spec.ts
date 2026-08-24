import { AuthService } from '../src/services/auth.service';
import { UserRepository, UserEntity } from '../src/repositories/user.repository';
import { AccountRepository } from '../src/repositories/account.repository';
import { UserEventPublisher } from '../src/events/user-event.publisher';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

describe('AuthService & Security Policy Tests', () => {
  let authService: AuthService;
  let mockUserRepo: Partial<UserRepository>;
  let mockAccountRepo: Partial<AccountRepository>;
  let mockEventPublisher: Partial<UserEventPublisher>;

  let mockPasswordHash: string;

  const mockActiveUser: UserEntity = {
    id: '11111111-1111-1111-1111-111111111111',
    first_name: 'Alex',
    last_name: 'Rivera',
    email: 'alex.rivera@enterprise.dev',
    password_hash: '',
    phone: '+1-555-0199',
    avatar_url: null,
    status: 'active',
    email_verified: true,
    roles: ['operator'],
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeAll(async () => {
    const salt = await bcrypt.genSalt(10);
    mockPasswordHash = await bcrypt.hash('CorrectPass123!', salt);
    mockActiveUser.password_hash = mockPasswordHash;
  });

  beforeEach(() => {
    mockUserRepo = {
      findByEmail: jest.fn().mockImplementation((email: string) => {
        if (email.toLowerCase() === mockActiveUser.email.toLowerCase()) {
          return Promise.resolve({ ...mockActiveUser });
        }
        return Promise.resolve(null);
      }),
      findById: jest.fn().mockImplementation((id: string) => {
        if (id === mockActiveUser.id) {
          return Promise.resolve({ ...mockActiveUser });
        }
        return Promise.resolve(null);
      }),
      create: jest.fn().mockImplementation((data: any) => {
        return Promise.resolve({
          id: '22222222-2222-2222-2222-222222222222',
          first_name: data.firstName,
          last_name: data.lastName,
          email: data.email,
          password_hash: data.passwordHash,
          phone: data.phone || null,
          avatar_url: null,
          status: data.status || 'pending',
          email_verified: data.emailVerified || false,
          requested_role: data.requestedRole || 'user',
          roles: data.roles || ['user'],
          created_at: new Date(),
          updated_at: new Date(),
        });
      }),
      recordLoginAttempt: jest.fn().mockResolvedValue(undefined),
      getRecentFailedAttempts: jest.fn().mockResolvedValue(0),
      setLockout: jest.fn().mockResolvedValue(undefined),
      clearLockout: jest.fn().mockResolvedValue(undefined),
      saveRefreshToken: jest.fn().mockResolvedValue(undefined),
      findRefreshToken: jest.fn().mockResolvedValue(null),
      revokeRefreshToken: jest.fn().mockResolvedValue(undefined),
      revokeAllUserRefreshTokens: jest.fn().mockResolvedValue(2),
      savePasswordResetToken: jest.fn().mockResolvedValue(undefined),
      findPasswordResetToken: jest.fn().mockResolvedValue(null),
      markPasswordResetTokenUsed: jest.fn().mockResolvedValue(undefined),
    };

    mockAccountRepo = {
      createEmailVerificationToken: jest.fn().mockResolvedValue(undefined),
      verifyEmailToken: jest.fn().mockResolvedValue(null),
      setEmailVerified: jest.fn().mockResolvedValue(undefined),
      logActivity: jest.fn().mockResolvedValue(undefined),
      updatePassword: jest.fn().mockResolvedValue(undefined),
    };

    mockEventPublisher = {
      publishUserCreated: jest.fn().mockResolvedValue(undefined),
    };

    const mockEmailService = {
      sendVerificationEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
      sendPasswordResetEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
      sendAccountApprovedEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
      sendSecurityAlertEmail: jest.fn().mockResolvedValue({ success: true, provider: 'console' }),
    };

    authService = new AuthService(
      mockUserRepo as UserRepository,
      mockAccountRepo as AccountRepository,
      mockEventPublisher as UserEventPublisher,
      mockEmailService as any
    );
  });

  describe('Registration & Access Requests', () => {
    it('should create self-registered user in PENDING status and generate email verification token', async () => {
      const result = await authService.register({
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane.doe@enterprise.dev',
        phone: '+1-555-0199',
        password: 'Password123!',
        requestedRole: 'operator',
        reason: 'Need gateway deploy access',
      });

      expect(result.status).toBe('pending');
      expect(result.requiresApproval).toBe(true);
      expect(result.emailVerificationToken).toBeDefined();
      expect(mockUserRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'jane.doe@enterprise.dev',
          status: 'pending',
          requestedRole: 'operator',
          emailVerified: false,
        })
      );
      expect(mockEventPublisher.publishUserCreated).toHaveBeenCalled();
    });

    it('should reject registration if email is already taken', async () => {
      await expect(
        authService.register({
          firstName: 'Alex',
          lastName: 'Rivera',
          email: 'alex.rivera@enterprise.dev',
          phone: '+1-555-0199',
          password: 'Password123!',
        })
      ).rejects.toThrow('An account with this email address already exists');
    });

    it('should prevent self-assigning admin role during registration', async () => {
      const res = await authService.register({
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@enterprise.dev',
        phone: '+1-555-0199',
        password: 'Password123!',
        requestedRole: 'admin',
      });

      expect(mockUserRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          requestedRole: 'operator', // Downgraded to operator for safety
        })
      );
    });
  });

  describe('Authentication & Lockout Protection', () => {
    it('should authenticate active user with correct credentials and issue tokens', async () => {
      const res = await authService.login('alex.rivera@enterprise.dev', 'CorrectPass123!');

      expect(res.user.email).toBe('alex.rivera@enterprise.dev');
      expect(res.tokens.accessToken).toBeDefined();
      expect(res.tokens.refreshToken).toBeDefined();
      expect(mockUserRepo.recordLoginAttempt).toHaveBeenCalledWith(mockActiveUser.id, mockActiveUser.email, expect.any(String), true);
    });

    it('should lock account after 5 failed login attempts within 15 minutes', async () => {
      (mockUserRepo.getRecentFailedAttempts as jest.Mock).mockResolvedValue(5);

      await expect(
        authService.login('alex.rivera@enterprise.dev', 'WrongPassword123!')
      ).rejects.toThrow('Account has been temporarily locked for 15 minutes');

      expect(mockUserRepo.setLockout).toHaveBeenCalled();
    });

    it('should block login if account is in PENDING approval state', async () => {
      (mockUserRepo.findByEmail as jest.Mock).mockResolvedValue({
        ...mockActiveUser,
        status: 'pending',
      });

      await expect(
        authService.login('alex.rivera@enterprise.dev', 'CorrectPass123!')
      ).rejects.toThrow('Your access request is currently pending administrator approval');
    });

    it('should block login if account is SUSPENDED', async () => {
      (mockUserRepo.findByEmail as jest.Mock).mockResolvedValue({
        ...mockActiveUser,
        status: 'suspended',
      });

      await expect(
        authService.login('alex.rivera@enterprise.dev', 'CorrectPass123!')
      ).rejects.toThrow('Account is suspended');
    });
  });

  describe('Password Recovery & Reset', () => {
    it('should generate password reset token for existing user', async () => {
      const res = await authService.forgotPassword({
        email: 'alex.rivera@enterprise.dev',
      });

      expect(res.success).toBe(true);
      expect(res.resetToken).toBeDefined();
      expect(mockUserRepo.savePasswordResetToken).toHaveBeenCalled();
    });

    it('should reset password, invalidate active sessions, and clear lockouts', async () => {
      const rawToken = 'sample-reset-token-12345';
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      (mockUserRepo.findPasswordResetToken as jest.Mock).mockResolvedValue({
        id: 'token-uuid',
        user_id: mockActiveUser.id,
        expires_at: new Date(Date.now() + 3600000),
        used_at: null,
      });

      const res = await authService.resetPassword({
        token: rawToken,
        newPassword: 'BrandNewSecurePass2026!#',
        confirmPassword: 'BrandNewSecurePass2026!#',
      });

      expect(res.success).toBe(true);
      expect(mockAccountRepo.updatePassword).toHaveBeenCalled();
      expect(mockUserRepo.revokeAllUserRefreshTokens).toHaveBeenCalledWith(mockActiveUser.id);
      expect(mockUserRepo.clearLockout).toHaveBeenCalledWith(mockActiveUser.id);
    });
  });

  describe('Email Verification', () => {
    it('should mark email verified on valid token', async () => {
      (mockAccountRepo.verifyEmailToken as jest.Mock).mockResolvedValue({
        id: 'token-id',
        userId: mockActiveUser.id,
      });

      const res = await authService.verifyEmail('raw-verification-token');

      expect(res.success).toBe(true);
      expect(mockAccountRepo.setEmailVerified).toHaveBeenCalledWith(mockActiveUser.id, true);
    });
  });
});
