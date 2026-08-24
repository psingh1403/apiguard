import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { UserRepository } from '../repositories/user.repository';
import { AccountRepository } from '../repositories/account.repository';
import { EmailService } from './email.service';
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

@Injectable()
export class AdminUserService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly accountRepo: AccountRepository,
    private readonly emailService: EmailService
  ) {}

  async getUsers(query: AdminUserQueryDto): Promise<PaginatedUsersDto> {
    return this.userRepo.findPaginated(query);
  }

  async getUserStats(): Promise<UserStatsDto> {
    return this.userRepo.getUserStats();
  }

  async getUserById(id: string): Promise<AdminUserDetailDto> {
    const detail = await this.userRepo.getUserDetail(id);
    if (!detail) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return detail;
  }

  async createUser(
    data: AdminCreateUserDto,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const fn = (data.firstName || '').trim();
    const ln = (data.lastName || '').trim();
    const em = (data.email || '').trim().toLowerCase();
    const ph = (data.phone || '').trim();
    const rawPassword = data.password || 'Password123!';

    if (!fn || fn.length < 3 || fn.length > 100 || !/^[a-zA-Z]+( [a-zA-Z]+)*$/.test(fn)) {
      throw new BadRequestException('First name must be between 3 and 100 characters and contain only letters');
    }
    if (!ln || ln.length < 3 || ln.length > 100 || !/^[a-zA-Z]+( [a-zA-Z]+)*$/.test(ln)) {
      throw new BadRequestException('Last name must be between 3 and 100 characters and contain only letters');
    }
    if (!em || em.length > 200 || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(em)) {
      throw new BadRequestException('A valid work email address is required');
    }
    if (ph && (!/^\+?[0-9\-]{7,20}$/.test(ph) || /\s/.test(ph))) {
      throw new BadRequestException('Phone number must be between 7 and 20 characters and contain only numbers, +, and -');
    }

    const hasMinLength = rawPassword.length >= 8;
    const hasUppercase = /[A-Z]/.test(rawPassword);
    const hasLowercase = /[a-z]/.test(rawPassword);
    const hasNumber = /[0-9]/.test(rawPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(rawPassword);
    if (!hasMinLength || !hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      throw new BadRequestException(
        'Password must meet complexity requirements: 8+ chars, uppercase, lowercase, number, and special symbol'
      );
    }

    const existing = await this.userRepo.findByEmail(em);
    if (existing) {
      throw new ConflictException('A user with this email address already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(rawPassword, salt);

    const user = await this.userRepo.create({
      firstName: fn,
      lastName: ln,
      email: em,
      passwordHash,
      phone: ph || undefined,
      status: data.status || 'active',
      emailVerified: data.emailVerified ?? true,
      roles: data.roles && data.roles.length > 0 ? data.roles : ['user'],
    });

    await this.accountRepo.logActivity(
      user.id,
      'USER_CREATED_BY_ADMIN',
      `Account created directly by administrator (${adminId || 'admin'})`,
      ipAddress,
      userAgent,
      { adminId, assignedRoles: user.roles, initialStatus: user.status }
    );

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
      createdAt: user.created_at.toISOString(),
      updatedAt: user.updated_at.toISOString(),
    };
  }

  async updateUser(
    id: string,
    data: AdminUpdateUserDto,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const existing = await this.userRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const updated = await this.userRepo.update(id, {
      firstName: data.firstName !== undefined ? data.firstName.trim() : undefined,
      lastName: data.lastName !== undefined ? data.lastName.trim() : undefined,
      phone: data.phone !== undefined ? (data.phone ? data.phone.trim() : null) : undefined,
      avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : undefined,
    });

    if (!updated) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.accountRepo.logActivity(
      id,
      'USER_UPDATED_BY_ADMIN',
      `User profile updated by administrator (${adminId || 'admin'})`,
      ipAddress,
      userAgent,
      { adminId, changes: data }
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
      roles: updated.roles || ['user'],
      requestedRole: updated.requested_role || null,
      lockedUntil: updated.locked_until ? new Date(updated.locked_until).toISOString() : null,
      createdAt: updated.created_at.toISOString(),
      updatedAt: updated.updated_at.toISOString(),
    };
  }

  async updateStatus(
    id: string,
    status: UserStatus,
    reason?: string,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const existing = await this.userRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // If status is suspended/deactivated/inactive, revoke all sessions
    if (status === 'suspended' || status === 'deactivated' || status === 'inactive') {
      await this.userRepo.revokeAllUserRefreshTokens(id);
    }

    // If changing to active, also clear any lockout
    let lockedUntil: Date | null | undefined = undefined;
    if (status === 'active') {
      lockedUntil = null;
    }

    const updated = await this.userRepo.update(id, {
      status,
      lockedUntil,
    });

    if (!updated) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.accountRepo.logActivity(
      id,
      'USER_STATUS_CHANGED',
      `Account status transitioned from '${existing.status}' to '${status}' by admin (${adminId || 'admin'})`,
      ipAddress,
      userAgent,
      { adminId, previousStatus: existing.status, newStatus: status, reason }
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
      roles: updated.roles || ['user'],
      requestedRole: updated.requested_role || null,
      lockedUntil: updated.locked_until ? new Date(updated.locked_until).toISOString() : null,
      createdAt: updated.created_at.toISOString(),
      updatedAt: updated.updated_at.toISOString(),
    };
  }

  async updateRoles(
    id: string,
    roles: string[],
    reason?: string,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const existing = await this.userRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (!roles || roles.length === 0) {
      throw new BadRequestException('At least one role must be assigned');
    }

    const updatedRoles = await this.userRepo.updateUserRoles(id, roles);

    await this.accountRepo.logActivity(
      id,
      'USER_ROLES_CHANGED',
      `Assigned platform roles updated to [${updatedRoles.join(', ')}] by admin (${adminId || 'admin'})`,
      ipAddress,
      userAgent,
      { adminId, previousRoles: existing.roles, newRoles: updatedRoles, reason }
    );

    const user = await this.userRepo.findById(id);
    if (!user) throw new NotFoundException('User not found');

    return {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      status: user.status,
      emailVerified: user.email_verified,
      roles: user.roles || updatedRoles,
      requestedRole: user.requested_role || null,
      lockedUntil: user.locked_until ? new Date(user.locked_until).toISOString() : null,
      createdAt: user.created_at.toISOString(),
      updatedAt: user.updated_at.toISOString(),
    };
  }

  async approveUser(
    id: string,
    assignedRole?: string,
    reason?: string,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (user.status !== 'pending') {
      throw new BadRequestException(`Cannot approve user with status '${user.status}'. Only 'pending' users can be approved.`);
    }

    const finalRole = assignedRole || user.requested_role || 'user';
    await this.userRepo.updateUserRoles(id, [finalRole]);

    const updated = await this.userRepo.update(id, {
      status: 'active',
      emailVerified: true, // Pre-verify email upon admin approval if requested
    });

    if (!updated) throw new NotFoundException('User not found');

    await this.accountRepo.logActivity(
      id,
      'USER_APPROVED',
      `Access request approved by admin (${adminId || 'admin'}) with role '${finalRole}'`,
      ipAddress,
      userAgent,
      { adminId, assignedRole: finalRole, reason }
    );

    // Dispatch transactional account approval email via configured provider
    await this.emailService.sendAccountApprovedEmail(updated.email, updated.first_name, finalRole);

    return {
      id: updated.id,
      firstName: updated.first_name,
      lastName: updated.last_name,
      email: updated.email,
      phone: updated.phone,
      avatarUrl: updated.avatar_url,
      status: updated.status,
      emailVerified: updated.email_verified,
      roles: [finalRole],
      requestedRole: updated.requested_role || null,
      lockedUntil: updated.locked_until ? new Date(updated.locked_until).toISOString() : null,
      createdAt: updated.created_at.toISOString(),
      updatedAt: updated.updated_at.toISOString(),
    };
  }

  async rejectUser(
    id: string,
    reason: string,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const updated = await this.userRepo.update(id, {
      status: 'inactive',
    });

    if (!updated) throw new NotFoundException('User not found');

    await this.accountRepo.logActivity(
      id,
      'USER_REJECTED',
      `Access request rejected by admin (${adminId || 'admin'}). Reason: ${reason}`,
      ipAddress,
      userAgent,
      { adminId, reason }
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
      roles: updated.roles || ['user'],
      requestedRole: updated.requested_role || null,
      lockedUntil: updated.locked_until ? new Date(updated.locked_until).toISOString() : null,
      createdAt: updated.created_at.toISOString(),
      updatedAt: updated.updated_at.toISOString(),
    };
  }

  async unlockUser(
    id: string,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserDto> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.userRepo.clearLockout(id);

    await this.accountRepo.logActivity(
      id,
      'ACCOUNT_UNLOCKED_BY_ADMIN',
      `Account lock manually cleared by administrator (${adminId || 'admin'})`,
      ipAddress,
      userAgent,
      { adminId }
    );

    const refreshed = await this.userRepo.findById(id);
    if (!refreshed) throw new NotFoundException('User not found');

    return {
      id: refreshed.id,
      firstName: refreshed.first_name,
      lastName: refreshed.last_name,
      email: refreshed.email,
      phone: refreshed.phone,
      avatarUrl: refreshed.avatar_url,
      status: refreshed.status,
      emailVerified: refreshed.email_verified,
      roles: refreshed.roles || ['user'],
      requestedRole: refreshed.requested_role || null,
      lockedUntil: null,
      createdAt: refreshed.created_at.toISOString(),
      updatedAt: refreshed.updated_at.toISOString(),
    };
  }

  async resetPassword(
    id: string,
    newPass: string,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean; message: string }> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (!newPass || newPass.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long');
    }

    const hasUpper = /[A-Z]/.test(newPass);
    const hasLower = /[a-z]/.test(newPass);
    const hasNumber = /[0-9]/.test(newPass);
    const hasSpecial = /[^A-Za-z0-9]/.test(newPass);

    if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) {
      throw new BadRequestException(
        'Password does not meet complexity requirements: must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character'
      );
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPass, salt);

    await this.accountRepo.updatePassword(id, passwordHash);
    await this.userRepo.revokeAllUserRefreshTokens(id);
    await this.userRepo.clearLockout(id);

    await this.accountRepo.logActivity(
      id,
      'PASSWORD_RESET_BY_ADMIN',
      `Account password reset by administrator (${adminId || 'admin'})`,
      ipAddress,
      userAgent,
      { adminId }
    );

    return { success: true, message: 'User password successfully reset and active sessions invalidated.' };
  }

  async getUserSessions(userId: string): Promise<UserSessionDto[]> {
    return this.accountRepo.getActiveSessions(userId);
  }

  async revokeUserSession(
    userId: string,
    sessionId: string,
    adminId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean }> {
    const revoked = await this.accountRepo.revokeSession(userId, sessionId);
    if (!revoked) {
      throw new NotFoundException('Session not found or already revoked');
    }

    await this.accountRepo.logActivity(
      userId,
      'SESSION_REVOKED_BY_ADMIN',
      `Session ${sessionId.substring(0, 8)}... was revoked by admin (${adminId || 'admin'})`,
      ipAddress,
      userAgent,
      { adminId, sessionId }
    );

    return { success: true };
  }

  async getUserActivity(userId: string, limit = 50): Promise<UserActivityEventDto[]> {
    return this.accountRepo.getActivityLogs(userId, limit);
  }

  async getUserLoginAttempts(userId: string, limit = 50): Promise<UserLoginAttemptDto[]> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return this.accountRepo.getLoginAttempts(userId, user.email, limit);
  }
}
