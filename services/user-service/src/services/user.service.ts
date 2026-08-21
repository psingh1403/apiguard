import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { UserDto, UserStatus } from '@apiguard/shared-types';

@Injectable()
export class UserService {
  constructor(private readonly userRepo: UserRepository) {}

  async getAllUsers(limit = 50, offset = 0): Promise<UserDto[]> {
    return this.userRepo.findAll(limit, offset);
  }

  async getUserById(id: string): Promise<UserDto> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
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

  async updateUser(
    id: string,
    data: { firstName?: string; lastName?: string; phone?: string | null; avatarUrl?: string | null; status?: UserStatus }
  ): Promise<UserDto> {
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

    const updated = await this.userRepo.update(id, data);
    if (!updated) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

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

  async deactivateUser(id: string): Promise<UserDto> {
    return this.updateUser(id, { status: 'deactivated' });
  }
}
