import { Injectable, NotFoundException } from '@nestjs/common';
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
      status: user.status,
      emailVerified: user.email_verified,
      roles: user.roles ?? ['user'],
      createdAt: user.created_at.toISOString(),
      updatedAt: user.updated_at.toISOString(),
    };
  }

  async updateUser(
    id: string,
    data: { firstName?: string; lastName?: string; phone?: string; status?: UserStatus }
  ): Promise<UserDto> {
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
