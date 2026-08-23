import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    example: 'developer@apiguard.dev',
    description: 'User email address',
  })
  email!: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'User plain text password',
  })
  password!: string;
}

export class RegisterDto {
  @ApiProperty({
    example: 'developer@apiguard.dev',
    description: 'Unique user email address',
  })
  email!: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Password (minimum 8 characters)',
  })
  password!: string;

  @ApiPropertyOptional({
    example: 'Password123!',
    description: 'Confirm password matching password',
  })
  confirmPassword?: string;

  @ApiProperty({
    example: 'Jane',
    description: 'First name',
  })
  firstName!: string;

  @ApiProperty({
    example: 'Doe',
    description: 'Last name',
  })
  lastName!: string;

  @ApiPropertyOptional({
    example: '+1-555-0199',
    description: 'Phone number',
  })
  phone?: string;

  @ApiPropertyOptional({
    example: 'operator',
    description: 'Requested role for administrator approval',
    enum: ['operator', 'auditor', 'user'],
  })
  requestedRole?: string;

  @ApiPropertyOptional({
    example: 'Need access to deploy microservices and configure gateway routes',
    description: 'Justification or reason for requested access level',
  })
  reason?: string;

  @ApiPropertyOptional({
    example: ['user'],
    description: 'Assigned roles (only admin can assign privileged roles)',
    enum: ['admin', 'operator', 'auditor', 'user'],
    isArray: true,
  })
  roles?: string[];
}

export class RefreshTokenDto {
  @ApiProperty({
    example: 'd3b07384d113edec49eaa6238ad5ff00...',
    description: 'Raw refresh token returned at login',
  })
  refreshToken!: string;
}

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'alex.smith@example.com',
    description: 'Registered user email address to receive password reset link',
  })
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty({
    example: 'a1b2c3d4e5f6...',
    description: 'Raw password reset token',
  })
  token!: string;

  @ApiProperty({
    example: 'NewSecurePass2026!#',
    description: 'New password meeting complexity criteria (8+ chars, upper, lower, number, symbol)',
  })
  newPassword!: string;

  @ApiProperty({
    example: 'NewSecurePass2026!#',
    description: 'Confirm new password',
  })
  confirmPassword!: string;
}

export class VerifyEmailDto {
  @ApiProperty({
    example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    description: 'Raw email verification token',
  })
  token!: string;
}
