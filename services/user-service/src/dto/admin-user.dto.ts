import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { UserStatus } from '@apiguard/shared-types';

export class AdminUserQueryDto {
  @ApiPropertyOptional({ example: 'alex', description: 'Search term for name or email' })
  search?: string;

  @ApiPropertyOptional({ example: 'active', enum: ['active', 'suspended', 'pending', 'inactive', 'locked', 'deactivated', 'all'] })
  status?: UserStatus | 'all';

  @ApiPropertyOptional({ example: 'operator', enum: ['admin', 'operator', 'auditor', 'user', 'all'] })
  role?: string | 'all';

  @ApiPropertyOptional({ example: 'createdAt', enum: ['createdAt', 'email', 'firstName', 'lastName', 'status'] })
  sortBy?: 'createdAt' | 'email' | 'firstName' | 'lastName' | 'status';

  @ApiPropertyOptional({ example: 'desc', enum: ['asc', 'desc'] })
  sortOrder?: 'asc' | 'desc';

  @ApiPropertyOptional({ example: 50, description: 'Page limit' })
  limit?: number;

  @ApiPropertyOptional({ example: 0, description: 'Page offset' })
  offset?: number;
}

export class AdminCreateUserDto {
  @ApiProperty({ example: 'Jane', description: 'User first name' })
  firstName!: string;

  @ApiProperty({ example: 'Doe', description: 'User last name' })
  lastName!: string;

  @ApiProperty({ example: 'jane.doe@example.com', description: 'User email' })
  email!: string;

  @ApiPropertyOptional({ example: 'Password123!', description: 'Initial password' })
  password?: string;

  @ApiPropertyOptional({ example: '+1-555-0199', description: 'Contact phone number' })
  phone?: string;

  @ApiPropertyOptional({ example: ['operator'], description: 'Assigned platform roles' })
  roles?: string[];

  @ApiPropertyOptional({ example: 'active', enum: ['active', 'pending', 'inactive', 'suspended', 'locked'] })
  status?: UserStatus;

  @ApiPropertyOptional({ example: true, description: 'Pre-verify email address' })
  emailVerified?: boolean;
}

export class AdminUpdateUserDto {
  @ApiPropertyOptional({ example: 'Jane', description: 'User first name' })
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe', description: 'User last name' })
  lastName?: string;

  @ApiPropertyOptional({ example: '+1-555-0199', description: 'Contact phone' })
  phone?: string;

  @ApiPropertyOptional({ example: 'https://images.example.com/avatar.jpg', description: 'Avatar URL' })
  avatarUrl?: string;
}

export class AdminUpdateStatusDto {
  @ApiProperty({ example: 'active', enum: ['active', 'suspended', 'pending', 'inactive', 'locked', 'deactivated'] })
  status!: UserStatus;

  @ApiPropertyOptional({ example: 'User requested account temporary deactivation', description: 'Reason for status update' })
  reason?: string;
}

export class AdminUpdateRoleDto {
  @ApiProperty({ example: ['operator', 'auditor'], description: 'Updated list of assigned roles' })
  roles!: string[];

  @ApiPropertyOptional({ example: 'Promoted to DevOps operator tier', description: 'Reason for role modification' })
  reason?: string;
}

export class AdminApproveDto {
  @ApiPropertyOptional({ example: 'operator', description: 'Role assigned upon approval (defaults to requestedRole or user)' })
  assignedRole?: string;

  @ApiPropertyOptional({ example: 'Approved access request for gateway operations', description: 'Approval note' })
  reason?: string;
}

export class AdminRejectDto {
  @ApiProperty({ example: 'Invalid company domain / unverified contractor', description: 'Reason for access rejection' })
  reason!: string;
}

export class AdminResetPasswordDto {
  @ApiProperty({ example: 'TemporaryPass2026!#', description: 'New password for the user account' })
  newPassword!: string;
}
