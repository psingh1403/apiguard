import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';
import { UserRepository, UserEntity } from '../repositories/user.repository';
import { AccountRepository } from '../repositories/account.repository';
import { loadUserServiceConfig } from '@apiguard/shared-config';
import {
  AuthTokens,
  UserDto,
  RegisterRequestDto,
  RegisterResponseDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from '@apiguard/shared-types';
import { UserEventPublisher } from '../events/user-event.publisher';
import { EmailService } from './email.service';

@Injectable()
export class AuthService {
  private config = loadUserServiceConfig();
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_MINUTES = 15;

  constructor(
    private readonly userRepo: UserRepository,
    private readonly accountRepo: AccountRepository,
    private readonly eventPublisher: UserEventPublisher,
    private readonly emailService: EmailService
  ) {}

  private mapEntityToDto(user: UserEntity): UserDto {
    return {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      status: user.status,
      emailVerified: user.email_verified,
      roles: user.roles || ['user'],
      requestedRole: user.requested_role || null,
      lockedUntil: user.locked_until ? new Date(user.locked_until).toISOString() : null,
      createdAt: user.created_at instanceof Date ? user.created_at.toISOString() : new Date(user.created_at).toISOString(),
      updatedAt: user.updated_at instanceof Date ? user.updated_at.toISOString() : new Date(user.updated_at).toISOString(),
    };
  }

  async register(
    data: RegisterRequestDto,
    ipAddress = '127.0.0.1',
    userAgent = 'APIGuard Web'
  ): Promise<RegisterResponseDto> {
    if (!data.email || !data.password || !data.firstName || !data.lastName || !data.phone) {
      throw new BadRequestException('First name, last name, email, phone number, and password are required');
    }

    if (
      data.firstName.startsWith(' ') ||
      data.firstName.endsWith(' ') ||
      !/^[a-zA-Z]+( [a-zA-Z]+)*$/.test(data.firstName) ||
      data.firstName.length < 3 ||
      data.firstName.length > 100
    ) {
      throw new BadRequestException(
        'First name must be 3-100 characters containing only alphabetic letters and a single space between words'
      );
    }

    if (
      data.lastName.startsWith(' ') ||
      data.lastName.endsWith(' ') ||
      !/^[a-zA-Z]+( [a-zA-Z]+)*$/.test(data.lastName) ||
      data.lastName.length < 3 ||
      data.lastName.length > 100
    ) {
      throw new BadRequestException(
        'Last name must be 3-100 characters containing only alphabetic letters and a single space between words'
      );
    }

    if (
      data.email.startsWith(' ') ||
      data.email.endsWith(' ') ||
      data.email.length > 200 ||
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(data.email)
    ) {
      throw new BadRequestException('Please provide a valid work email address (max 200 characters)');
    }

    if (
      /\s/.test(data.phone) ||
      !/^\+?[0-9\-]+$/.test(data.phone) ||
      data.phone.length < 7 ||
      data.phone.length > 20
    ) {
      throw new BadRequestException(
        'Phone number must be between 7-20 characters without spaces (only numbers, +, and - allowed)'
      );
    }

    if (data.confirmPassword && data.password !== data.confirmPassword) {
      throw new BadRequestException('Password confirmation does not match');
    }

    // Password strength check
    if (data.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long');
    }

    const email = data.email.toLowerCase().trim();
    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictException('An account with this email address already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    // Sanitize requested role: users cannot self-assign admin
    let requestedRole = (data.requestedRole || 'user').toLowerCase().trim();
    if (requestedRole === 'admin') {
      requestedRole = 'operator'; // Downgrade self-requested admin to operator for review
    }

    // New self-registered users are created in 'pending' status requiring admin approval
    const user = await this.userRepo.create({
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email,
      passwordHash,
      phone: data.phone?.trim() || undefined,
      status: 'pending',
      requestedRole,
      emailVerified: false,
      roles: ['user'], // Baseline role until approved
    });

    // Generate cryptographic email verification token
    const rawVerificationToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawVerificationToken).digest('hex');
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await this.accountRepo.createEmailVerificationToken(user.id, tokenHash, verificationExpiry);

    // Publish UserCreated domain event to RabbitMQ
    await this.eventPublisher.publishUserCreated({
      userId: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      roles: user.roles || ['user'],
    });

    // Log security audit event
    await this.accountRepo.logActivity(
      user.id,
      'USER_REGISTERED',
      `New user account registered (${user.email}) in pending approval state`,
      ipAddress,
      userAgent,
      { requestedRole, reason: data.reason }
    );

    // Dispatch transactional verification email via configured provider
    await this.emailService.sendVerificationEmail(user.email, user.first_name, rawVerificationToken);

    const userDto = this.mapEntityToDto(user);

    return {
      user: userDto,
      status: 'pending',
      message: 'Account registered successfully. Your access request is currently pending administrator review and email verification.',
      requiresApproval: true,
      emailVerificationToken: rawVerificationToken,
    };
  }

  async login(
    email: string,
    password: string,
    ipAddress = '127.0.0.1',
    userAgent = 'APIGuard Web'
  ): Promise<{ user: UserDto; tokens: AuthTokens }> {
    if (!email || !password) {
      await this.userRepo.recordLoginAttempt(null, email || 'unknown', ipAddress, false);
      throw new BadRequestException('Email and password are required');
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await this.userRepo.findByEmail(cleanEmail);

    if (!user) {
      await this.userRepo.recordLoginAttempt(null, cleanEmail, ipAddress, false);
      throw new UnauthorizedException('Invalid email or password');
    }

    // 1. Check temporary lockout status
    if (user.locked_until) {
      const lockExpiry = new Date(user.locked_until);
      const now = new Date();

      if (lockExpiry > now) {
        const remainingMinutes = Math.ceil((lockExpiry.getTime() - now.getTime()) / (60 * 1000));
        await this.userRepo.recordLoginAttempt(user.id, cleanEmail, ipAddress, false);
        throw new UnauthorizedException(
          `Account is temporarily locked due to repeated failed login attempts. Please try again in ${remainingMinutes} minute(s) or contact your administrator.`
        );
      } else {
        // Auto-unlock when lockout duration has elapsed
        await this.userRepo.clearLockout(user.id);
        user.status = 'active';
        user.locked_until = null;
      }
    } else if (user.status === 'locked') {
      await this.userRepo.recordLoginAttempt(user.id, cleanEmail, ipAddress, false);
      throw new UnauthorizedException('Account is locked. Please contact your system administrator.');
    }

    // 2. Check account lifecycle status
    if (user.status === 'pending') {
      await this.userRepo.recordLoginAttempt(user.id, cleanEmail, ipAddress, false);
      throw new UnauthorizedException(
        'Your access request is currently pending administrator approval. You will receive access once an administrator approves your account.'
      );
    }

    if (user.status === 'suspended') {
      await this.userRepo.recordLoginAttempt(user.id, cleanEmail, ipAddress, false);
      throw new UnauthorizedException('Account is suspended. Please contact security support.');
    }

    if (user.status === 'inactive' || user.status === 'deactivated') {
      await this.userRepo.recordLoginAttempt(user.id, cleanEmail, ipAddress, false);
      throw new UnauthorizedException('Account is inactive. Please contact your administrator to reactivate your access.');
    }

    // 3. Verify password hash
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await this.userRepo.recordLoginAttempt(user.id, cleanEmail, ipAddress, false);
      await this.accountRepo.logActivity(
        user.id,
        'LOGIN_FAILED',
        'Failed authentication attempt (invalid password)',
        ipAddress,
        userAgent
      );

      // Check failed attempts count in the last 15 minutes
      const failedCount = await this.userRepo.getRecentFailedAttempts(cleanEmail, this.LOCKOUT_MINUTES);
      if (failedCount >= this.MAX_FAILED_ATTEMPTS) {
        const lockoutExpiration = new Date(Date.now() + this.LOCKOUT_MINUTES * 60 * 1000);
        await this.userRepo.setLockout(user.id, lockoutExpiration);

        await this.accountRepo.logActivity(
          user.id,
          'ACCOUNT_LOCKED',
          `Account temporarily locked for ${this.LOCKOUT_MINUTES} minutes after ${failedCount} consecutive failed login attempts`,
          ipAddress,
          userAgent,
          { failedCount, lockedUntil: lockoutExpiration.toISOString() }
        );

        throw new UnauthorizedException(
          `Account has been temporarily locked for ${this.LOCKOUT_MINUTES} minutes due to ${failedCount} consecutive failed login attempts.`
        );
      }

      const attemptsRemaining = Math.max(0, this.MAX_FAILED_ATTEMPTS - failedCount);
      throw new UnauthorizedException(
        attemptsRemaining > 0
          ? `Invalid email or password. ${attemptsRemaining} attempt(s) remaining before temporary lockout.`
          : 'Invalid email or password'
      );
    }

    // 4. Successful login
    await this.userRepo.recordLoginAttempt(user.id, cleanEmail, ipAddress, true);

    const userDto = this.mapEntityToDto(user);
    const tokens = await this.generateTokens(userDto, userAgent, ipAddress);

    await this.accountRepo.logActivity(
      user.id,
      'LOGIN_SUCCESS',
      'Successful authentication session initiated',
      ipAddress,
      userAgent
    );

    return { user: userDto, tokens };
  }

  async refreshTokens(
    rawRefreshToken: string,
    userAgent = 'APIGuard Web',
    ipAddress = '127.0.0.1'
  ): Promise<AuthTokens> {
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      throw new UnauthorizedException('Refresh token is required');
    }

    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    const stored = await this.userRepo.findRefreshToken(tokenHash);

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token: credential does not exist');
    }

    if (stored.revoked_at) {
      throw new UnauthorizedException('Revoked refresh token: this session has already been invalidated or rotated');
    }

    if (new Date(stored.expires_at) < new Date()) {
      throw new UnauthorizedException('Expired refresh token: session has expired. Please sign in again');
    }

    // Revoke old refresh token (strict rotation)
    await this.userRepo.revokeRefreshToken(tokenHash);

    const user = await this.userRepo.findById(stored.user_id);
    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('User account is invalid, pending, or inactive');
    }

    const userDto = this.mapEntityToDto(user);
    return this.generateTokens(userDto, userAgent, ipAddress);
  }

  async logout(
    rawRefreshToken?: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean; message: string }> {
    if (rawRefreshToken && typeof rawRefreshToken === 'string') {
      const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
      await this.userRepo.revokeRefreshToken(tokenHash);
    }

    if (userId) {
      await this.accountRepo.logActivity(
        userId,
        'LOGOUT',
        'User signed out of current session',
        ipAddress,
        userAgent
      );
    }

    return { success: true, message: 'Successfully signed out' };
  }

  async logoutAll(
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean; revokedCount: number }> {
    const revokedCount = await this.userRepo.revokeAllUserRefreshTokens(userId);

    await this.accountRepo.logActivity(
      userId,
      'ALL_SESSIONS_REVOKED',
      `Signed out of all (${revokedCount}) active sessions across all devices`,
      ipAddress,
      userAgent,
      { count: revokedCount }
    );

    return { success: true, revokedCount };
  }

  async forgotPassword(
    data: ForgotPasswordDto,
    ipAddress = '127.0.0.1',
    userAgent = 'APIGuard Web'
  ): Promise<{ success: boolean; message: string; resetToken?: string }> {
    if (!data.email) {
      throw new BadRequestException('Email address is required');
    }

    const user = await this.userRepo.findByEmail(data.email.toLowerCase().trim());
    if (!user) {
      // Safe response against user enumeration
      return {
        success: true,
        message: 'If an account exists with this email address, a password reset link has been dispatched.',
      };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.userRepo.savePasswordResetToken(user.id, tokenHash, expiresAt);

    await this.accountRepo.logActivity(
      user.id,
      'PASSWORD_RESET_REQUESTED',
      `Password reset link requested for ${user.email}`,
      ipAddress,
      userAgent
    );

    // Dispatch transactional password reset email via configured provider
    await this.emailService.sendPasswordResetEmail(user.email, user.first_name, rawToken);

    return {
      success: true,
      message: 'If an account exists with this email address, a password reset link has been dispatched.',
      resetToken: rawToken, // Returned for dev/test verification
    };
  }

  async resetPassword(
    data: ResetPasswordDto,
    ipAddress = '127.0.0.1',
    userAgent = 'APIGuard Web'
  ): Promise<{ success: boolean; message: string }> {
    if (!data.token || !data.newPassword) {
      throw new BadRequestException('Reset token and new password are required');
    }

    if (data.confirmPassword && data.newPassword !== data.confirmPassword) {
      throw new BadRequestException('Password confirmation does not match');
    }

    // Password strength check
    const hasMinLength = data.newPassword.length >= 8;
    const hasUppercase = /[A-Z]/.test(data.newPassword);
    const hasLowercase = /[a-z]/.test(data.newPassword);
    const hasNumber = /[0-9]/.test(data.newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(data.newPassword);

    if (!hasMinLength || !hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      throw new BadRequestException(
        'Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character'
      );
    }

    const tokenHash = crypto.createHash('sha256').update(data.token).digest('hex');
    const tokenRecord = await this.userRepo.findPasswordResetToken(tokenHash);

    if (!tokenRecord) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    if (tokenRecord.used_at || new Date(tokenRecord.expires_at) < new Date()) {
      throw new BadRequestException('Password reset token has expired or has already been used');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.newPassword, salt);

    await this.accountRepo.updatePassword(tokenRecord.user_id, passwordHash);
    await this.userRepo.markPasswordResetTokenUsed(tokenRecord.id);

    // Invalidate all active sessions for security
    await this.userRepo.revokeAllUserRefreshTokens(tokenRecord.user_id);

    // Clear any active lockout
    await this.userRepo.clearLockout(tokenRecord.user_id);

    await this.accountRepo.logActivity(
      tokenRecord.user_id,
      'PASSWORD_RESET_COMPLETED',
      'Password was successfully reset using cryptographic recovery token',
      ipAddress,
      userAgent
    );

    return {
      success: true,
      message: 'Password successfully updated. You may now sign in with your new credentials.',
    };
  }

  async verifyEmail(
    rawToken: string,
    ipAddress = '127.0.0.1',
    userAgent = 'APIGuard Web'
  ): Promise<{ success: boolean; message: string }> {
    if (!rawToken) {
      throw new BadRequestException('Email verification token is required');
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const record = await this.accountRepo.verifyEmailToken(tokenHash);

    if (!record) {
      throw new BadRequestException('Email verification token is invalid or has expired');
    }

    await this.accountRepo.setEmailVerified(record.userId, true);

    await this.accountRepo.logActivity(
      record.userId,
      'EMAIL_VERIFIED',
      'Email address successfully verified',
      ipAddress,
      userAgent
    );

    return {
      success: true,
      message: 'Email address successfully verified!',
    };
  }

  private async generateTokens(
    user: UserDto,
    userAgent = 'APIGuard Web',
    ipAddress = '127.0.0.1'
  ): Promise<AuthTokens> {
    const payload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      name: `${user.firstName} ${user.lastName}`.trim(),
    };

    const accessToken = jwt.sign(payload, this.config.JWT_SECRET, {
      expiresIn: this.config.JWT_EXPIRATION as jwt.SignOptions['expiresIn'],
    });

    const rawRefreshToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.userRepo.saveRefreshToken(user.id, tokenHash, expiresAt, userAgent, ipAddress);

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 86400,
      tokenType: 'Bearer',
    };
  }
}
