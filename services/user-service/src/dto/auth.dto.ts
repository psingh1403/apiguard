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
    example: ['user'],
    description: 'Assigned roles',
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
