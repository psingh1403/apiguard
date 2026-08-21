import { Injectable, UnauthorizedException, BadRequestException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';
import { UserRepository } from '../repositories/user.repository';
import { loadUserServiceConfig } from '@apiguard/shared-config';
import { AuthTokens, UserDto } from '@apiguard/shared-types';
import { UserEventPublisher } from '../events/user-event.publisher';

@Injectable()
export class AuthService {
  private config = loadUserServiceConfig();

  constructor(
    private readonly userRepo: UserRepository,
    private readonly eventPublisher: UserEventPublisher
  ) {}

  async register(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
    roles?: string[];
  }): Promise<{ user: UserDto; tokens: AuthTokens }> {
    const existing = await this.userRepo.findByEmail(data.email);
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const user = await this.userRepo.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash,
      phone: data.phone,
      roles: data.roles ?? ['user'],
    });

    // Publish UserCreated domain event
    await this.eventPublisher.publishUserCreated({
      userId: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      roles: user.roles ?? ['user'],
    });

    const userDto: UserDto = {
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

    const tokens = await this.generateTokens(userDto);
    return { user: userDto, tokens };
  }

  async login(
    email: string,
    password: string,
    ipAddress = '127.0.0.1'
  ): Promise<{ user: UserDto; tokens: AuthTokens }> {
    if (!email || !password) {
      await this.userRepo.recordLoginAttempt(null, email || 'unknown', ipAddress, false);
      throw new BadRequestException('Email and password are required');
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      await this.userRepo.recordLoginAttempt(null, email, ipAddress, false);
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await this.userRepo.recordLoginAttempt(user.id, email, ipAddress, false);
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException(`Account is ${user.status}. Please contact support.`);
    }

    await this.userRepo.recordLoginAttempt(user.id, email, ipAddress, true);

    const userDto: UserDto = {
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

    const tokens = await this.generateTokens(userDto);
    return { user: userDto, tokens };
  }

  async refreshTokens(rawRefreshToken: string): Promise<AuthTokens> {
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      throw new UnauthorizedException('Refresh token is required');
    }

    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    const stored = await this.userRepo.findRefreshToken(tokenHash);

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token: credential does not exist');
    }

    if (stored.revoked_at) {
      throw new UnauthorizedException('Revoked refresh token: this token has already been used or revoked');
    }

    if (new Date(stored.expires_at) < new Date()) {
      throw new UnauthorizedException('Expired refresh token: token has expired. Please log in again');
    }

    // Revoke used refresh token (strict token rotation)
    await this.userRepo.revokeRefreshToken(tokenHash);

    const user = await this.userRepo.findById(stored.user_id);
    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('User account is invalid or inactive');
    }

    const userDto: UserDto = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      phone: user.phone,
      status: user.status,
      emailVerified: user.email_verified,
      roles: user.roles ?? ['user'],
      createdAt: user.created_at.toISOString(),
      updatedAt: user.updated_at.toISOString(),
    };

    return this.generateTokens(userDto);
  }

  async logout(rawRefreshToken?: string): Promise<{ success: boolean; message: string }> {
    if (rawRefreshToken && typeof rawRefreshToken === 'string') {
      const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
      await this.userRepo.revokeRefreshToken(tokenHash);
    }
    return { success: true, message: 'Successfully signed out' };
  }

  private async generateTokens(user: UserDto): Promise<AuthTokens> {
    const payload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      name: `${user.firstName} ${user.lastName}`,
    };

    const accessToken = jwt.sign(payload, this.config.JWT_SECRET, {
      expiresIn: this.config.JWT_EXPIRATION as jwt.SignOptions['expiresIn'],
    });

    const rawRefreshToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.userRepo.saveRefreshToken(user.id, tokenHash, expiresAt);

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 86400,
      tokenType: 'Bearer',
    };
  }
}
