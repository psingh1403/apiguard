import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    example: 'Pushpendra',
    description: 'User first name',
  })
  firstName?: string;

  @ApiPropertyOptional({
    example: 'Singh',
    description: 'User last name',
  })
  lastName?: string;

  @ApiPropertyOptional({
    example: '+1-555-0101',
    description: 'Contact phone number',
  })
  phone?: string;

  @ApiPropertyOptional({
    example: 'data:image/png;base64,...',
    description: 'User avatar data URL or image URL',
  })
  avatarUrl?: string | null;
}

export class AvatarUploadDto {
  @ApiProperty({
    example: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...',
    description: 'Profile avatar image base64 data URL or external asset URL',
  })
  avatar!: string;
}

export class ChangePasswordDto {
  @ApiProperty({
    example: 'Password123!',
    description: 'Current active password',
  })
  currentPassword!: string;

  @ApiProperty({
    example: 'NewSecurePass2026!#',
    description: 'New password (minimum 8 chars, uppercase, lowercase, number, symbol)',
  })
  newPassword!: string;

  @ApiProperty({
    example: 'NewSecurePass2026!#',
    description: 'Confirmation matching newPassword',
  })
  confirmPassword!: string;
}

export class EmailVerifyDto {
  @ApiProperty({
    example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    description: 'Raw email verification token',
  })
  token!: string;
}

export class UpdatePreferencesDto {
  @ApiPropertyOptional({
    example: 'dark',
    enum: ['light', 'dark', 'system'],
    description: 'Theme preference',
  })
  theme?: 'light' | 'dark' | 'system';

  @ApiPropertyOptional({
    example: 'en',
    description: 'Interface language (ISO 639-1 code)',
  })
  language?: string;

  @ApiPropertyOptional({
    example: 'America/New_York',
    description: 'IANA timezone identifier',
  })
  timezone?: string;
}

export class UpdateNotificationPreferencesDto {
  @ApiPropertyOptional({ example: true, description: 'Alert when a new login occurs from a new device' })
  securityNewLogin?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Alert upon failed login attempts' })
  securityFailedLogin?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Alert when account password is changed' })
  securityPasswordChanged?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Alert when a new session token is created' })
  securityNewSession?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Alert if account is ever suspended' })
  securityAccountSuspended?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Platform incident notifications' })
  platformServiceIncidents?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Scheduled maintenance notifications' })
  platformMaintenance?: boolean;

  @ApiPropertyOptional({ example: false, description: 'Product update announcements' })
  platformProductUpdates?: boolean;
}
