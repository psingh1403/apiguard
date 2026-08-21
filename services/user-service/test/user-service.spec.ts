import { UserService } from '../src/services/user.service';
import { UserRepository } from '../src/repositories/user.repository';
import { UserDto } from '@apiguard/shared-types';

describe('UserService Unit Tests', () => {
  let userService: UserService;
  let mockUserRepo: Partial<UserRepository>;

  const sampleUser: UserDto = {
    id: 'a0000000-0000-0000-0000-000000000001',
    firstName: 'Pushpendra',
    lastName: 'Singh',
    email: 'admin@apiguard.dev',
    status: 'active',
    emailVerified: true,
    roles: ['admin'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    mockUserRepo = {
      findAll: jest.fn().mockResolvedValue([sampleUser]),
      findById: jest.fn().mockImplementation((id: string) => {
        if (id === sampleUser.id) return Promise.resolve({
          ...sampleUser,
          first_name: sampleUser.firstName,
          last_name: sampleUser.lastName,
          password_hash: 'hash',
          email_verified: sampleUser.emailVerified,
          created_at: new Date(sampleUser.createdAt),
          updated_at: new Date(sampleUser.updatedAt),
        });
        return Promise.resolve(null);
      }),
      update: jest.fn().mockImplementation((id: string, data: any) => {
        return Promise.resolve({
          ...sampleUser,
          first_name: data.firstName || sampleUser.firstName,
          last_name: data.lastName || sampleUser.lastName,
          password_hash: 'hash',
          email_verified: sampleUser.emailVerified,
          status: data.status || sampleUser.status,
          created_at: new Date(sampleUser.createdAt),
          updated_at: new Date(sampleUser.updatedAt),
        });
      }),
    };

    userService = new UserService(mockUserRepo as UserRepository);
  });

  it('should list all users', async () => {
    const users = await userService.getAllUsers();
    expect(users).toHaveLength(1);
    expect(users[0].email).toBe('admin@apiguard.dev');
  });

  it('should get user by id', async () => {
    const user = await userService.getUserById('a0000000-0000-0000-0000-000000000001');
    expect(user.firstName).toBe('Pushpendra');
    expect(user.roles).toContain('admin');
  });

  it('should throw NotFoundException for non-existent user', async () => {
    await expect(userService.getUserById('non-existent-id')).rejects.toThrow();
  });

  it('should deactivate user', async () => {
    const deactivated = await userService.deactivateUser('a0000000-0000-0000-0000-000000000001');
    expect(deactivated.status).toBe('deactivated');
  });
});
