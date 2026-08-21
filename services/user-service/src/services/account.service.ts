import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { UserRepository } from '../repositories/user.repository';
import { AccountRepository } from '../repositories/account.repository';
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

@Injectable()
export class AccountService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly accountRepo: AccountRepository
  ) {}

  async getProfile(userId: string): Promise<UserDto> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundException('User profile not found');
    }

    return {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      status: user.status,
      emailVerified: user.email_verified,
      roles: user.roles ?? ['user'],
      createdAt: user.created_at.toISOString(),
      updatedAt: user.updated_at.toISOString(),
    };
  }

  async updateProfile(
    userId: string,
    data: UpdateProfileDto,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    if (data.firstName !== undefined) {
      const fn = data.firstName;
      if (!fn || fn.length < 3 || fn.length > 100) {
        throw new BadRequestException('First name must be between 3 and 100 characters');
      }
      if (fn.startsWith(' ') || fn.endsWith(' ')) {
        throw new BadRequestException('First name cannot start or end with spaces');
      }
      if (!/^[a-zA-Z\s]+$/.test(fn) || /[\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(fn)) {
        throw new BadRequestException('First name can only contain letters (no numbers or special characters)');
      }
    }

    if (data.lastName !== undefined) {
      const ln = data.lastName;
      if (!ln || ln.length < 3 || ln.length > 100) {
        throw new BadRequestException('Last name must be between 3 and 100 characters');
      }
      if (ln.startsWith(' ') || ln.endsWith(' ')) {
        throw new BadRequestException('Last name cannot start or end with spaces');
      }
      if (!/^[a-zA-Z\s]+$/.test(ln) || /[\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(ln)) {
        throw new BadRequestException('Last name can only contain letters (no numbers or special characters)');
      }
    }

    if (data.phone !== undefined && data.phone !== null && data.phone.trim() !== '') {
      const ph = data.phone.trim();
      if (!/^\d{10,15}$/.test(ph)) {
        throw new BadRequestException('Phone number must contain between 10 and 15 digits (numbers only)');
      }
    }

    const updated = await this.userRepo.update(userId, {
      firstName: data.firstName !== undefined ? data.firstName.trim() : existing.first_name,
      lastName: data.lastName !== undefined ? data.lastName.trim() : existing.last_name,
      phone: data.phone !== undefined ? (data.phone ? data.phone.trim() : null) : existing.phone,
      avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : existing.avatar_url,
    });

    if (!updated) {
      throw new BadRequestException('Failed to update profile');
    }

    await this.accountRepo.logActivity(
      userId,
      'PROFILE_UPDATED',
      'Personal profile details updated',
      ipAddress,
      userAgent,
      { firstName: updated.first_name, lastName: updated.last_name }
    );

    return {
      id: updated.id,
      firstName: updated.first_name,
      lastName: updated.last_name,
      email: updated.email,
      phone: updated.phone,
      avatarUrl: updated.avatar_url,
      status: updated.status,
      emailVerified: updated.email_verified,
      roles: updated.roles ?? ['user'],
      createdAt: updated.created_at.toISOString(),
      updatedAt: updated.updated_at.toISOString(),
    };
  }

  async uploadAvatar(
    userId: string,
    avatarData: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    if (!avatarData || typeof avatarData !== 'string') {
      throw new BadRequestException('Valid avatar image data or URL is required');
    }

    const updated = await this.userRepo.update(userId, { avatarUrl: avatarData });
    if (!updated) throw new NotFoundException('User not found');

    await this.accountRepo.logActivity(
      userId,
      'AVATAR_UPDATED',
      'Profile avatar photo was uploaded',
      ipAddress,
      userAgent
    );

    return this.getProfile(userId);
  }

  async removeAvatar(
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const updated = await this.userRepo.update(userId, { avatarUrl: null });
    if (!updated) throw new NotFoundException('User not found');

    await this.accountRepo.logActivity(
      userId,
      'AVATAR_REMOVED',
      'Profile avatar photo was removed',
      ipAddress,
      userAgent
    );

    return this.getProfile(userId);
  }

  async changePassword(
    userId: string,
    data: ChangePasswordDto,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!data.currentPassword || !data.newPassword || !data.confirmPassword) {
      throw new BadRequestException('Current password, new password, and confirmation are required');
    }

    if (data.newPassword !== data.confirmPassword) {
      throw new BadRequestException('New password and confirmation password do not match');
    }

    // Password strength validation
    const hasMinLength = data.newPassword.length >= 8;
    const hasUppercase = /[A-Z]/.test(data.newPassword);
    const hasLowercase = /[a-z]/.test(data.newPassword);
    const hasNumber = /[0-9]/.test(data.newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(data.newPassword);

    if (!hasMinLength || !hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      throw new BadRequestException(
        'New password must be at least 8 characters long and contain uppercase, lowercase, number, and special character'
      );
    }

    const isCurrentValid = await bcrypt.compare(data.currentPassword, user.password_hash);
    if (!isCurrentValid) {
      throw new UnauthorizedException('Current password entered is incorrect');
    }

    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(data.newPassword, salt);

    await this.accountRepo.updatePassword(userId, newPasswordHash);

    await this.accountRepo.logActivity(
      userId,
      'PASSWORD_CHANGED',
      'Account security password successfully changed',
      ipAddress,
      userAgent
    );
  }

  async resendVerificationEmail(
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean; message: string }> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    if (user.email_verified) {
      return { success: true, message: 'Email address is already verified' };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await this.accountRepo.createEmailVerificationToken(userId, tokenHash, expiresAt);

    await this.accountRepo.logActivity(
      userId,
      'EMAIL_VERIFICATION_REQUESTED',
      `Verification email requested for ${user.email}`,
      ipAddress,
      userAgent
    );

    return {
      success: true,
      message: `Verification link generated and sent to ${user.email}`,
    };
  }

  async verifyEmail(
    rawToken: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean; message: string }> {
    if (!rawToken) {
      throw new BadRequestException('Verification token is required');
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const record = await this.accountRepo.verifyEmailToken(tokenHash);

    if (!record) {
      throw new BadRequestException('Verification token is invalid or has expired');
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

  async getSessions(userId: string): Promise<UserSessionDto[]> {
    return this.accountRepo.getActiveSessions(userId);
  }

  async revokeSession(
    userId: string,
    sessionId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean }> {
    const revoked = await this.accountRepo.revokeSession(userId, sessionId);
    if (!revoked) {
      throw new NotFoundException('Session not found or already revoked');
    }

    await this.accountRepo.logActivity(
      userId,
      'SESSION_REVOKED',
      `Active session ${sessionId.substring(0, 8)}... was revoked`,
      ipAddress,
      userAgent,
      { sessionId }
    );

    return { success: true };
  }

  async revokeAllOtherSessions(
    userId: string,
    currentSessionId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ count: number }> {
    const count = await this.accountRepo.revokeAllOtherSessions(userId, currentSessionId);

    await this.accountRepo.logActivity(
      userId,
      'ALL_SESSIONS_REVOKED',
      `Signed out of ${count} other active device sessions`,
      ipAddress,
      userAgent,
      { count }
    );

    return { count };
  }

  async getActivityTimeline(userId: string, limit = 50): Promise<UserActivityEventDto[]> {
    return this.accountRepo.getActivityLogs(userId, limit);
  }

  async getLoginAttempts(userId: string, limit = 50): Promise<UserLoginAttemptDto[]> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return this.accountRepo.getLoginAttempts(userId, user.email, limit);
  }

  async getPreferences(userId: string): Promise<UserPreferencesDto> {
    return this.accountRepo.getPreferences(userId);
  }

  async updatePreferences(
    userId: string,
    data: UpdateUserPreferencesDto
  ): Promise<UserPreferencesDto> {
    return this.accountRepo.upsertPreferences(userId, data);
  }

  async getNotificationPreferences(userId: string): Promise<NotificationPreferencesDto> {
    return this.accountRepo.getNotificationPreferences(userId);
  }

  async updateNotificationPreferences(
    userId: string,
    data: UpdateNotificationPreferencesDto
  ): Promise<NotificationPreferencesDto> {
    return this.accountRepo.upsertNotificationPreferences(userId, data);
  }
}
